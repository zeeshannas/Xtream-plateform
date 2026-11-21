import bcrypt from "bcryptjs";
import { one, query } from "@/lib/db";
import { HttpError, json, readJson, route, signCoachToken } from "@/lib/http";

// Coaches sign in with the email + password set for them in the admin panel (Coach table).
export const POST = route(async ({ req }) => {
  const body = await readJson(req);
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const coach = await one("SELECT * FROM Coach WHERE email = ?", [email]);
  const ok = coach && coach.isActive && (await bcrypt.compare(password, coach.passwordHash));
  if (!ok) throw new HttpError(401, "Invalid email or password.");
  await query("UPDATE Coach SET lastLoginAt = NOW(3) WHERE id = ?", [coach.id]);
  return json({ token: signCoachToken(coach.id), coach: { id: coach.id, name: coach.name, email: coach.email } });
}, { auth: false });
