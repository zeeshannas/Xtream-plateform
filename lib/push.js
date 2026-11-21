import "./env";
import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getMessaging } from "firebase-admin/messaging";
import { readFileSync } from "node:fs";

// Firebase service account: either FIREBASE_SERVICE_ACCOUNT_PATH (a .json file) or
// FIREBASE_SERVICE_ACCOUNT (the JSON itself). Without one, pushes are skipped.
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
    const app = getApps().find((a) => a.name === "coach-push") ?? initializeApp({ credential: cert(JSON.parse(raw)) }, "coach-push");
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
