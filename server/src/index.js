import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import { randomInt, randomUUID } from "node:crypto";
import { one, query, pool } from "./db.js";
import { authenticateCoach, signCoachToken } from "./auth.js";
import { sendAthleteWelcome } from "./mail.js";
import { pushConfigured, sendPush } from "./push.js";
import { signUrl, uploadImage, uploadsConfigured } from "./s3.js";

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") ?? "*" }));
app.use(express.json({ limit: "100kb" }));

// Express 5 forwards rejected promises from async handlers to the error handler below.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newCode = () => "C-" + Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
const PASSWORD_CHARS = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const newPassword = () => Array.from({ length: 10 }, () => PASSWORD_CHARS[randomInt(PASSWORD_CHARS.length)]).join("");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const short = (v, max) => {
  const s = typeof v === "string" ? v.trim() : "";
  if (s.length > max) throw new HttpError(400, `Must be ${max} characters or fewer.`);
  return s || null;
};

app.get("/", (_req, res) => res.json({ name: "Xtreme Forge Coach API", dashboard: "Open the web dashboard at http://localhost:5173" }));
app.get("/health", (_req, res) => res.json({ ok: true }));

// ---------------------------------------------------------------- coach auth
// Coaches sign in with the email + password set for them in the admin panel (Coach table).
app.post("/auth/login", async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  const coach = await one("SELECT * FROM Coach WHERE email = ?", [email]);
  const ok = coach && coach.isActive && (await bcrypt.compare(password, coach.passwordHash));
  if (!ok) throw new HttpError(401, "Invalid email or password.");
  await query("UPDATE Coach SET lastLoginAt = NOW(3) WHERE id = ?", [coach.id]);
  res.json({ token: signCoachToken(coach.id), coach: { id: coach.id, name: coach.name, email: coach.email } });
});

// ------------------------------------------------------------------ coach API
const coachApi = express.Router();
coachApi.use(authenticateCoach);

const linkOf = async (coachId, athleteId) => {
  const link = await one("SELECT * FROM CoachAthlete WHERE coachId = ? AND athleteId = ? AND status = 'active'", [coachId, athleteId]);
  if (!link) throw new HttpError(404, "Athlete not found in your team.");
  return link;
};

const profileOf = async (coach) => {
  const [{ athletes }] = await query("SELECT COUNT(*) AS athletes FROM CoachAthlete WHERE coachId = ? AND status = 'active'", [coach.id]);
  return {
    name: coach.name,
    email: coach.email,
    avatarUrl: await signUrl(coach.avatarUrl),
    bio: coach.bio,
    address: coach.address,
    inviteCode: coach.inviteCode,
    athleteCount: Number(athletes),
  };
};

coachApi.get("/profile", async (req, res) => res.json(await profileOf(req.coach)));

coachApi.put("/profile", async (req, res) => {
  const name = String(req.body?.name ?? "").trim();
  if (name.length < 2 || name.length > 100) throw new HttpError(400, "Enter your full name.");
  const bio = short(req.body?.bio, 300);
  const address = short(req.body?.address, 255);
  await query("UPDATE Coach SET name = ?, bio = ?, address = ?, updatedAt = NOW(3) WHERE id = ?", [name, bio, address, req.coach.id]);
  res.json(await profileOf({ ...req.coach, name, bio, address }));
});

const IMAGE_EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
// The browser sends the picked file as the raw request body (Content-Type = the image type).
coachApi.put("/profile/photo", express.raw({ type: Object.keys(IMAGE_EXT), limit: "5mb" }), async (req, res) => {
  const type = String(req.headers["content-type"] ?? "").split(";")[0];
  if (!IMAGE_EXT[type] || !Buffer.isBuffer(req.body) || !req.body.length) {
    throw new HttpError(400, "Choose a JPG, PNG or WebP image up to 5 MB.");
  }
  if (!uploadsConfigured()) throw new HttpError(503, "Image uploads are not configured.");
  const avatarUrl = await uploadImage(`uploads/image/coach-${req.coach.id}-${randomUUID()}.${IMAGE_EXT[type]}`, req.body, type);
  await query("UPDATE Coach SET avatarUrl = ?, updatedAt = NOW(3) WHERE id = ?", [avatarUrl, req.coach.id]);
  res.json({ avatarUrl: await signUrl(avatarUrl) });
});

coachApi.get("/athletes", async (req, res) => {
  const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 60) : "";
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
    search ? [req.coach.id, like, like] : [req.coach.id],
  );
  res.json({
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

const GENDERS = ["male", "female", "other"];
const GOALS = ["lose_weight", "build_muscle", "stay_active"];
const ACTIVITY = ["sedentary", "lightly_active", "moderately_active", "very_active"];
const num = (v) => (v === "" || v == null ? null : Number(v));
// Optional athlete details. The Profile table needs age, gender, height, weight, goal and
// activity level together, so either all six are given or none (no profile row is created).
function parseProfile(p) {
  if (!p || typeof p !== "object") return null;
  const f = { age: num(p.age), gender: p.gender || null, heightCm: num(p.heightCm), weightKg: num(p.weightKg), fitnessGoal: p.fitnessGoal || null, activityLevel: p.activityLevel || null };
  const given = Object.values(f).filter((v) => v !== null);
  const extras = [p.calorieGoal, p.injuryDetails, p.hasInjury].some((v) => v !== "" && v != null && v !== false);
  if (!given.length && !extras) return null;
  if (given.length < 6) throw new HttpError(400, "To save profile details, fill age, gender, height, weight, goal and activity level together, or leave them all empty.");
  if (!Number.isInteger(f.age) || f.age < 10 || f.age > 100) throw new HttpError(400, "Age must be between 10 and 100.");
  if (!(f.heightCm >= 100 && f.heightCm <= 250)) throw new HttpError(400, "Height must be 100-250 cm.");
  if (!(f.weightKg >= 25 && f.weightKg <= 300)) throw new HttpError(400, "Weight must be 25-300 kg.");
  if (!GENDERS.includes(f.gender)) throw new HttpError(400, "Choose a gender.");
  if (!GOALS.includes(f.fitnessGoal)) throw new HttpError(400, "Choose a goal.");
  if (!ACTIVITY.includes(f.activityLevel)) throw new HttpError(400, "Choose an activity level.");
  const calorieGoal = num(p.calorieGoal);
  if (calorieGoal !== null && (!Number.isInteger(calorieGoal) || calorieGoal < 800 || calorieGoal > 8000)) throw new HttpError(400, "Calorie goal must be 800-8000.");
  const hasInjury = Boolean(p.hasInjury);
  const injuryDetails = hasInjury ? short(p.injuryDetails, 500) : null;
  return { ...f, calorieGoal, hasInjury, injuryDetails };
}

// Coach adds an athlete: creates the app account (email + password) already on this
// coach's team, then emails the athlete their login and the coach's code.
coachApi.post("/athletes", async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  if (!EMAIL_RE.test(email) || email.length > 190) throw new HttpError(400, "Enter a valid email address.");
  if (password.length < 8 || password.length > 72) throw new HttpError(400, "Password must be 8-72 characters.");
  // Name is optional: fall back to the part of the email before the @.
  let fullName = String(req.body?.fullName ?? "").trim();
  if (fullName.length > 100) throw new HttpError(400, "Name must be 100 characters or fewer.");
  if (!fullName) fullName = email.split("@")[0].split(/[._-]+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ").slice(0, 100);
  const profile = parseProfile(req.body?.profile);
  // Never take over an existing account: that athlete joins with the invite code instead.
  if (await one("SELECT id FROM `User` WHERE email = ?", [email])) {
    throw new HttpError(409, "That email already has an account. Ask the athlete to join with your invite code in the app.");
  }
  const passwordHash = await bcrypt.hash(password, 12);

  const conn = await pool.getConnection();
  let athleteId;
  try {
    await conn.beginTransaction();
    const [u] = await conn.query(
      "INSERT INTO `User` (email, passwordHash, fullName, role, emailVerifiedAt, updatedAt) VALUES (?, ?, ?, 'user', NOW(3), NOW(3))",
      [email, passwordHash, fullName],
    );
    athleteId = u.insertId;
    await conn.query("INSERT INTO CoachAthlete (coachId, athleteId) VALUES (?, ?)", [req.coach.id, athleteId]);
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

  const emailSent = await sendAthleteWelcome({
    athleteName: fullName,
    coachName: req.coach.name,
    email,
    password,
    inviteCode: req.coach.inviteCode,
  });
  // The password is returned once so the coach can pass it on if the email did not go through.
  res.status(201).json({ athlete: { id: athleteId, fullName, email }, password, inviteCode: req.coach.inviteCode, emailSent });
});

coachApi.get("/athletes/:athleteId", async (req, res) => {
  const athleteId = Number(req.params.athleteId);
  const link = await linkOf(req.coach.id, athleteId);
  const athlete = await one(
    "SELECT id, fullName, email, avatarUrl, createdAt, lastLoginAt, timezone FROM `User` WHERE id = ?",
    [athleteId],
  );
  athlete.avatarUrl = await signUrl(athlete.avatarUrl);
  const profile = await one("SELECT * FROM Profile WHERE userId = ?", [athleteId]);
  const streak = await one("SELECT * FROM Streak WHERE userId = ?", [athleteId]);
  const dailyReports = await query("SELECT * FROM DailyReport WHERE userId = ? ORDER BY date DESC LIMIT 14", [athleteId]);
  const recentWorkouts = await query(
    `SELECT id, planTitle, date, durationSeconds, caloriesBurned, completedAt FROM WorkoutSession
     WHERE userId = ? AND status = 'completed' ORDER BY startedAt DESC LIMIT 10`,
    [athleteId],
  );
  res.json({ athlete: { ...athlete, profile, streak }, joinedAt: link.joinedAt, dailyReports, recentWorkouts });
});

// Everything an athlete does in the app, for the tabs on the athlete detail page.
coachApi.get("/athletes/:athleteId/activity", async (req, res) => {
  const athleteId = Number(req.params.athleteId);
  await linkOf(req.coach.id, athleteId);
  const [sessions, plans, custom, exercises, challenges, community, dietPlans, dietDays, dietLogs, cbt, cbtProgram] = await Promise.all([
    query(`SELECT id, planTitle, status, date, durationSeconds, caloriesBurned, startedAt, completedAt FROM WorkoutSession
           WHERE userId = ? ORDER BY startedAt DESC LIMIT 30`, [athleteId]),
    query(`SELECT e.id, p.title, p.difficulty, e.status, e.currentDayNumber, e.startedAt, e.completedAt FROM PlanEnrollment e
           JOIN WorkoutPlan p ON p.id = e.planId WHERE e.userId = ? ORDER BY e.startedAt DESC LIMIT 20`, [athleteId]),
    query("SELECT id, name, level, plannedMinutes, createdAt FROM UserWorkout WHERE userId = ? ORDER BY createdAt DESC LIMIT 20", [athleteId]),
    query(`SELECT el.id, ex.name, el.setsCompleted, el.repsCompleted, el.durationSeconds, el.status, s.date, s.planTitle
           FROM ExerciseLog el JOIN WorkoutSession s ON s.id = el.sessionId JOIN Exercise ex ON ex.id = el.exerciseId
           WHERE s.userId = ? ORDER BY el.id DESC LIMIT 40`, [athleteId]),
    query(`SELECT ch.id, c.challenge_name AS name, ch.status, ch.completedAt, ch.createdAt FROM ChallengeHistory ch
           JOIN challenge c ON c.challenge_id = ch.challengeId WHERE ch.userId = ? ORDER BY ch.createdAt DESC LIMIT 30`, [athleteId]),
    query(`SELECT w.id, cc.title, w.value, w.label, w.forDay, w.createdAt FROM CommunityWeeklyEntry w
           LEFT JOIN CommunityChallenge cc ON cc.id = w.challengeId WHERE w.userId = ? ORDER BY w.createdAt DESC LIMIT 20`, [athleteId]),
    query(`SELECT a.id, p.title, p.cuisine, p.durationDays, a.status, a.currentDay, a.startedAt FROM DietPlanActivation a
           JOIN DietPlan p ON p.id = a.dietPlanId WHERE a.userId = ? ORDER BY a.startedAt DESC LIMIT 10`, [athleteId]),
    query(`SELECT date, SUM(calories) AS calories, SUM(protein) AS protein, SUM(carbs) AS carbs, SUM(fat) AS fat, COUNT(*) AS meals
           FROM DietLog WHERE userId = ? GROUP BY date ORDER BY date DESC LIMIT 14`, [athleteId]),
    query("SELECT id, date, mealType, calories, protein, carbs, fat FROM DietLog WHERE userId = ? ORDER BY date DESC, id DESC LIMIT 20", [athleteId]),
    query(`SELECT d.dayNumber, d.title, cp.reflection, cp.completedAt FROM CbtDayProgress cp
           JOIN CbtDay d ON d.id = cp.dayId WHERE cp.userId = ? ORDER BY d.dayNumber`, [athleteId]),
    one("SELECT title, totalDays FROM CbtProgram WHERE isActive = 1 ORDER BY id LIMIT 1"),
  ]);
  res.json({
    workouts: { sessions, plans, custom },
    exercises,
    challenges: { history: challenges, community },
    diet: { plans: dietPlans, days: dietDays, logs: dietLogs },
    cbt: { program: cbtProgram, completed: cbt },
  });
});

// Coach sends one notification to one or many athletes of their own team.
coachApi.post("/notify", async (req, res) => {
  const body = String(req.body?.body ?? "").trim();
  if (!body) throw new HttpError(400, "Write a message first.");
  if (body.length > 500) throw new HttpError(400, "Message must be 500 characters or fewer.");
  const ids = Array.isArray(req.body?.athleteIds) ? [...new Set(req.body.athleteIds.map(Number).filter(Number.isInteger))].slice(0, 500) : [];
  if (!ids.length) throw new HttpError(400, "Select at least one athlete.");
  // Only athletes on this coach's team, whatever the client sent.
  const team = await query("SELECT athleteId FROM CoachAthlete WHERE coachId = ? AND status = 'active' AND athleteId IN (?)", [req.coach.id, ids]);
  const targets = team.map((r) => r.athleteId);
  if (!targets.length) throw new HttpError(404, "None of those athletes are on your team.");
  const devices = await query("SELECT token FROM DeviceToken WHERE userId IN (?)", [targets]);
  const tokens = devices.map((d) => d.token);
  const configured = pushConfigured();
  const r = configured ? await sendPush(tokens, { title: req.coach.name, body, data: { type: "coach_message" } }) : { sent: 0, failed: 0, errors: [] };
  res.json({ configured, athletes: targets.length, devices: tokens.length, sent: r.sent, failed: r.failed, errors: r.errors });
});

coachApi.delete("/athletes/:athleteId", async (req, res) => {
  const link = await linkOf(req.coach.id, Number(req.params.athleteId));
  await query("DELETE FROM CoachAthlete WHERE id = ?", [link.id]);
  res.json({ success: true });
});

app.use("/coach", coachApi);

app.use((err, _req, res, _next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
  if (err.type === "entity.too.large") return res.status(413).json({ message: "That file is too large." });
  console.error(err);
  res.status(500).json({ message: "Something went wrong." });
});

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => console.log(`Coach platform API on http://localhost:${port}`));
