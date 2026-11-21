import "./env";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

// Same bucket / env vars as the app API and the admin panel. The bucket is private:
// images are stored as plain URLs and signed for reading.
// Vercel reserves AWS_REGION / AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY and overrides them at runtime,
// so on Vercel use the S3_* names instead (they take priority; the AWS_* names still work locally).
const bucket = process.env.S3_BUCKET || process.env.AWS_S3_BUCKET;
const region = process.env.S3_REGION || process.env.AWS_REGION;
const accessKeyId = process.env.S3_ACCESS_KEY_ID || process.env.AWS_ACCESS_KEY_ID;
const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY || process.env.AWS_SECRET_ACCESS_KEY;
const base = (process.env.AWS_S3_PUBLIC_URL_BASE?.trim() || (bucket && region ? `https://${bucket}.s3.${region}.amazonaws.com` : "")).replace(/\/$/, "");

const client =
  bucket && region
    ? new S3Client({
        region,
        credentials: accessKeyId ? { accessKeyId, secretAccessKey } : undefined,
        requestChecksumCalculation: "WHEN_REQUIRED",
      })
    : null;

export const uploadsConfigured = () => Boolean(client);

export async function uploadImage(key, body, contentType) {
  if (!client) throw new Error("Image uploads are not configured.");
  console.log("S3 upload", { bucket, region, hasKeys: Boolean(accessKeyId), key });
  await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }));
  return `${base}/${key}`;
}

// A one-hour read URL for one of our objects; anything else (an OAuth avatar, an
// external link) passes through unchanged.
export async function signUrl(url) {
  if (!url || !client || !url.startsWith(`${base}/`)) return url ?? null;
  const key = decodeURIComponent(url.slice(base.length + 1).split("?")[0]);
  try {
    return await getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: 3600 });
  } catch (e) {
    console.error("S3 signUrl failed:", e.name, e.message);
    return null;
  }
}
