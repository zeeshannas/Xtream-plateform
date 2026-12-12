import bcrypt from "bcryptjs";
import { getPool, one, query } from "@/lib/db";
import { HttpError, json, readJson, route } from "@/lib/http";
import { EMAIL_RE, parseProfile } from "@/lib/coach";
import { sendAthleteWelcome } from "@/lib/mail";
import { signUrl } from "@/lib/gcs";

export const GET = route(async ({ req, coach }) => {
  const q = new URL(req.url).searchParams.get("search");
  const search = typeof q === "string" ? q.trim().slice(0, 60) : "";
  const like = `%${search.replace(/[%_\\]/g, "\\$&")}%`;
  const rows = await query(
    `SELECT ca.joinedAt, u.id, u.fullName, u.email, u.avatarUrl, u.lastLoginAt,
            s.currentStreakCount AS streak, s.totalWorkoutsCount AS totalWorkouts, s.lastActiveDate,
            p.fitnessGoal
     FROM CoachAthlete ca
     JOIN \`User\` u ON u.id = ca.athleteId
     LEFT JOIN Streak s ON s.userId = u.id
     LEFT JOIN Profile p ON p.userId = u.id
     WHERE ca.coachId = ? AND ca.status = 'active'
       ${search ? "AND (u.fullName LIKE ? OR u.email LIKE ?)" : ""}
     ORDER BY ca.joinedAt DESC`,
    search ? [coach.id, like, like] : [coach.id],
  );
  return json({
    athletes: await Promise.all(
      rows.map(async (r) => ({
        id: r.id,
        fullName: r.fullName,
        email: r.email,
        avatarUrl: await signUrl(r.avatarUrl),
        lastLoginAt: r.lastLoginAt,
        joinedAt: r.joinedAt,
        streak: r.streak ?? 0,
        totalWorkouts: r.totalWorkouts ?? 0,
        lastActiveDate: r.lastActiveDate ?? null,
        fitnessGoal: r.fitnessGoal ?? null,
      })),
    ),
  });
});

// Coach adds an athlete: creates the app account (email + password) already on this
// coach's team, then emails the athlete their login and the coach's code.
export const POST = route(async ({ req, coach }) => {
  const body = await readJson(req);
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  if (!EMAIL_RE.test(email) || email.length > 190) throw new HttpError(400, "Enter a valid email address.");
  if (password.length < 8 || password.length > 72) throw new HttpError(400, "Password must be 8-72 characters.");
  // Name is optional: fall back to the part of the email before the @.
  let fullName = String(body.fullName ?? "").trim();
  if (fullName.length > 100) throw new HttpError(400, "Name must be 100 characters or fewer.");
  if (!fullName) fullName = email.split("@")[0].split(/[._-]+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ").slice(0, 100);
  const profile = parseProfile(body.profile);
  // Never take over an existing account: that athlete joins with the invite code instead.
  if (await one("SELECT id FROM `User` WHERE email = ?", [email])) {
    throw new HttpError(409, "That email already has an account. Ask the athlete to join with your invite code in the app.");
  }
  const passwordHash = await bcrypt.hash(password, 12);

  const conn = await getPool().getConnection();
  let athleteId;
  try {
    await conn.beginTransaction();
    const [u] = await conn.query(
      "INSERT INTO `User` (email, passwordHash, fullName, role, emailVerifiedAt, updatedAt) VALUES (?, ?, ?, 'user', NOW(3), NOW(3))",
      [email, passwordHash, fullName],
    );
    athleteId = u.insertId;
    await conn.query("INSERT INTO CoachAthlete (coachId, athleteId) VALUES (?, ?)", [coach.id, athleteId]);
    if (profile) {
      await conn.query(
        "INSERT INTO Profile (userId, age, gender, heightCm, weightKg, fitnessGoal, activityLevel, hasInjury, injuryDetails, calorieGoal, assessmentCompletedAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(3), NOW(3))",
        [athleteId, profile.age, profile.gender, profile.heightCm, profile.weightKg, profile.fitnessGoal, profile.activityLevel, profile.hasInjury ? 1 : 0, profile.injuryDetails, profile.calorieGoal],
      );
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    if (e.code === "ER_DUP_ENTRY") throw new HttpError(409, "That email already has an account.");
    throw e;
  } finally {
    conn.release();
  }

  const emailSent = await sendAthleteWelcome({ athleteName: fullName, coachName: coach.name, email, password, inviteCode: coach.inviteCode });
  // The password is returned once so the coach can pass it on if the email did not go through.
  return json({ athlete: { id: athleteId, fullName, email }, password, inviteCode: coach.inviteCode, emailSent }, 201);
});
