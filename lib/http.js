import "./env";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { one } from "./db.js";

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const json = (data, status = 200) => NextResponse.json(data, { status });

// Coaches sign in with their own credentials (the Coach table) and get a token signed with
// their OWN secret, so it can never be accepted by the app API (and vice versa).
const secret = () => {
  if (!process.env.COACH_JWT_SECRET) throw new Error("COACH_JWT_SECRET is not set");
  return process.env.COACH_JWT_SECRET;
};
export const signCoachToken = (coachId) => jwt.sign({ sub: String(coachId), kind: "coach" }, secret(), { expiresIn: "12h" });

async function coachFrom(req) {
  const header = req.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw new HttpError(401, "Missing bearer token.");
  let payload;
  try {
    payload = jwt.verify(token, secret());
  } catch {
    throw new HttpError(401, "Invalid or expired token.");
  }
  if (payload.kind !== "coach") throw new HttpError(401, "Invalid or expired token.");
  const coach = await one("SELECT * FROM Coach WHERE id = ?", [Number(payload.sub)]);
  if (!coach || !coach.isActive) throw new HttpError(401, "Account is not active.");
  return coach;
}

// Wraps a route handler: every error becomes { message } with the right status.
// `auth: true` (default) requires a coach token and passes the coach as ctx.coach.
export function route(handler, { auth = true } = {}) {
  return async (req, routeCtx) => {
    try {
      const params = routeCtx?.params ? await routeCtx.params : {};
      const coach = auth ? await coachFrom(req) : null;
      return await handler({ req, params, coach });
    } catch (e) {
      if (e instanceof HttpError) return json({ message: e.message }, e.status);
      console.error(e);
      return json({ message: "Something went wrong." }, 500);
    }
  };
}

export const readJson = async (req) => {
  try {
    return await req.json();
  } catch {
    return {};
  }
};
