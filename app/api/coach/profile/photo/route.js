import { randomUUID } from "node:crypto";
import { query } from "@/lib/db";
import { HttpError, json, route } from "@/lib/http";
import { signUrl, uploadImage, uploadsConfigured } from "@/lib/gcs";

const IMAGE_EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 4 * 1024 * 1024;

// The browser sends the picked file as the raw request body (Content-Type = the image type).
export const PUT = route(async ({ req, coach }) => {
  const type = String(req.headers.get("content-type") ?? "").split(";")[0];
  if (!IMAGE_EXT[type]) throw new HttpError(400, "Choose a JPG, PNG or WebP image up to 4 MB.");
  const body = Buffer.from(await req.arrayBuffer());
  if (!body.length || body.length > MAX_BYTES) throw new HttpError(400, "Choose a JPG, PNG or WebP image up to 4 MB.");
  if (!uploadsConfigured()) console.error("GCS not configured: set GCS_BUCKET and GCS_CREDENTIALS_JSON");
  if (!uploadsConfigured()) throw new HttpError(503, "Image uploads are not configured.");
  const avatarUrl = await uploadImage(`uploads/image/coach-${coach.id}-${randomUUID()}.${IMAGE_EXT[type]}`, body, type);
  await query("UPDATE Coach SET avatarUrl = ?, updatedAt = NOW(3) WHERE id = ?", [avatarUrl, coach.id]);
  return json({ avatarUrl: await signUrl(avatarUrl) });
});
