import { query } from "@/lib/db";
import { HttpError, json, readJson, route } from "@/lib/http";
import { profileOf, short } from "@/lib/coach";

export const GET = route(async ({ coach }) => json(await profileOf(coach)));

export const PUT = route(async ({ req, coach }) => {
  const body = await readJson(req);
  const name = String(body.name ?? "").trim();
  if (name.length < 2 || name.length > 100) throw new HttpError(400, "Enter your full name.");
  const bio = short(body.bio, 300);
  const address = short(body.address, 255);
  await query("UPDATE Coach SET name = ?, bio = ?, address = ?, updatedAt = NOW(3) WHERE id = ?", [name, bio, address, coach.id]);
  return json(await profileOf({ ...coach, name, bio, address }));
});
