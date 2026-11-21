import jwt from "jsonwebtoken";
import { one } from "./db.js";

// Coaches sign in with their own credentials (the Coach table) and get a token signed
// with their OWN secret, so it can never be accepted by the app API (and vice versa).
// (Athlete-side endpoints live in the main app API: /my-coach.)
const COACH_SECRET = process.env.COACH_JWT_SECRET;
if (!COACH_SECRET) throw new Error("COACH_JWT_SECRET is not set");

export const signCoachToken = (coachId) => jwt.sign({ sub: String(coachId), kind: "coach" }, COACH_SECRET, { expiresIn: "12h" });

const bearer = (req) => {
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
};

export async function authenticateCoach(req, res, next) {
  const token = bearer(req);
  if (!token) return res.status(401).json({ message: "Missing bearer token." });
  let payload;
  try {
    payload = jwt.verify(token, COACH_SECRET);
  } catch {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
  if (payload.kind !== "coach") return res.status(401).json({ message: "Invalid or expired token." });
  const coach = await one("SELECT * FROM Coach WHERE id = ?", [Number(payload.sub)]);
  if (!coach || !coach.isActive) return res.status(401).json({ message: "Account is not active." });
  req.coach = coach;
  next();
}
