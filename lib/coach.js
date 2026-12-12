import { randomInt } from "node:crypto";
import { one, query } from "./db.js";
import { HttpError } from "./http.js";
import { signUrl } from "./gcs.js";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const newCode = () => "C-" + Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const short = (v, max) => {
  const s = typeof v === "string" ? v.trim() : "";
  if (s.length > max) throw new HttpError(400, `Must be ${max} characters or fewer.`);
  return s || null;
};

// The athlete must be on this coach's team, whatever id the client sends.
export const linkOf = async (coachId, athleteId) => {
  const link = await one("SELECT * FROM CoachAthlete WHERE coachId = ? AND athleteId = ? AND status = 'active'", [coachId, athleteId]);
  if (!link) throw new HttpError(404, "Athlete not found in your team.");
  return link;
};

export const profileOf = async (coach) => {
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

const GENDERS = ["male", "female", "other"];
const GOALS = ["lose_weight", "build_muscle", "stay_active"];
const ACTIVITY = ["sedentary", "lightly_active", "moderately_active", "very_active"];
const num = (v) => (v === "" || v == null ? null : Number(v));

// Optional athlete details. The Profile table needs age, gender, height, weight, goal and
// activity level together, so either all six are given or none (no profile row is created).
export function parseProfile(p) {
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
