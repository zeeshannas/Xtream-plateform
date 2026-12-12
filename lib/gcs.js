import "./env";
import { Storage } from "@google-cloud/storage";

// Media (images / videos) lives in Google Cloud Storage. The bucket is private: files are stored as
// plain URLs and signed (v4, 1 hour) for reading.
// Env: GCS_BUCKET and GCS_CREDENTIALS_JSON (the service account key JSON, or base64 of it).

function parseCredentials(raw) {
  let s = raw.trim();
  if (!s.startsWith("{") && !s.startsWith("\\{")) {
    try { s = Buffer.from(s, "base64").toString("utf8"); } catch {}
  }
  const unescaped = s.replace(/\\"/g, '"');
  const candidates = [s, s.replace(/\r?\n/g, "\\n"), unescaped, unescaped.replace(/\r?\n/g, "\\n")];
  let obj, err;
  for (const c of candidates) {
    try { obj = JSON.parse(c); break; } catch (e) { err = err ?? e; }
  }
  if (!obj) throw err;
  if (obj.private_key) obj.private_key = obj.private_key.replace(/\\n/g, "\n");
  return obj;
}

const bucketName = process.env.GCS_BUCKET;
let bucket = null;
if (bucketName && process.env.GCS_CREDENTIALS_JSON) {
  try {
    const credentials = parseCredentials(process.env.GCS_CREDENTIALS_JSON);
    bucket = new Storage({ projectId: credentials.project_id, credentials }).bucket(bucketName);
  } catch (e) {
    console.error("GCS credentials invalid:", e.message);
  }
}

const base = bucketName ? `https://storage.googleapis.com/${bucketName}` : "";

export const uploadsConfigured = () => Boolean(bucket);

export async function uploadImage(key, body, contentType) {
  if (!bucket) throw new Error("Image uploads are not configured.");
  await bucket.file(key).save(body, { contentType, resumable: false });
  return `${base}/${key}`;
}

// Object key if `url` points at our bucket (any common GCS URL form), else null.
function keyFromUrl(url) {
  const prefixes = [`${base}/`, `https://${bucketName}.storage.googleapis.com/`, `gs://${bucketName}/`];
  const p = prefixes.find((x) => url.startsWith(x));
  return p ? decodeURIComponent(url.slice(p.length).split("?")[0]) : null;
}

// A one-hour read URL for one of our objects; anything else (an OAuth avatar, an
// external link) passes through unchanged.
export async function signUrl(url) {
  if (!url || !bucket) return url ?? null;
  const key = keyFromUrl(url);
  if (!key) return url;
  try {
    const [signed] = await bucket.file(key).getSignedUrl({ version: "v4", action: "read", expires: Date.now() + 3600 * 1000 });
    return signed;
  } catch (e) {
    console.error("GCS signUrl failed:", e.message);
    return null;
  }
}
