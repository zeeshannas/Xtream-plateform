import "./env";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { readFileSync } from "node:fs";

// Firebase service account: either FIREBASE_SERVICE_ACCOUNT_PATH (a .json file) or
// FIREBASE_SERVICE_ACCOUNT (the JSON itself). Without one, pushes are skipped.
// Tolerates what hosting dashboards do to the JSON: base64-encoded value, raw newlines inside
// private_key (invalid JSON), or an already-escaped key.
function parseServiceAccount(raw) {
  let s = raw.trim();
  if (!s.startsWith("{") && !s.startsWith("\\{")) {
    try { s = Buffer.from(s, "base64").toString("utf8"); } catch {}
  }
  const unescaped = s.replace(/\\"/g, '"'); // backslash-escaped quotes: {\"type\":...}
  const candidates = [
    s,
    s.replace(/\r?\n/g, "\\n"), // raw newlines inside private_key
    unescaped,
    unescaped.replace(/\r?\n/g, "\\n"),
  ];
  let obj, err;
  for (const c of candidates) {
    try { obj = JSON.parse(c); break; } catch (e) { err = err ?? e; }
  }
  if (!obj) throw err;
  if (obj.private_key) obj.private_key = obj.private_key.replace(/\\n/g, "\n");
  return obj;
}

let messaging = null;
let tried = false;
function messagingClient() {
  if (tried) return messaging;
  tried = true;
  try {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_PATH
      ? readFileSync(process.env.FIREBASE_SERVICE_ACCOUNT_PATH, "utf8")
      : process.env.FIREBASE_SERVICE_ACCOUNT_JSON ?? process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) return null;
    const app = getApps().find((a) => a.name === "coach-push") ?? initializeApp({ credential: cert(parseServiceAccount(raw)) }, "coach-push");
    messaging = getMessaging(app);
  } catch (e) {
    console.warn("Push disabled, Firebase credentials invalid:", e.message);
  }
  return messaging;
}

export const pushConfigured = () => Boolean(messagingClient());

// Sends one notification to a list of device tokens (max 500 per call).
// Returns { sent, failed, errors } where errors lists the Firebase error codes. Tokens are never deleted here.
export async function sendPush(tokens, { title, body, data }) {
  const m = messagingClient();
  if (!m || !tokens.length) return { sent: 0, failed: tokens.length, errors: [] };
  let sent = 0, failed = 0;
  const errors = new Set();
  for (let i = 0; i < tokens.length; i += 500) {
    const chunk = tokens.slice(i, i + 500);
    const r = await m.sendEachForMulticast({ tokens: chunk, notification: { title, body }, data: data ?? {} });
    sent += r.successCount;
    failed += r.failureCount;
    r.responses.forEach((x) => { if (x.error) { errors.add(x.error.code ?? x.error.message); console.warn("push failed:", x.error.code, x.error.message); } });
  }
  return { sent, failed, errors: [...errors] };
}
