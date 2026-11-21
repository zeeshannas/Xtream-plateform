import { query } from "@/lib/db";
import { HttpError, json, readJson, route } from "@/lib/http";
import { pushConfigured, sendPush } from "@/lib/push";

// Coach sends one notification to one or many athletes of their own team.
export const POST = route(async ({ req, coach }) => {
  const input = await readJson(req);
  const body = String(input.body ?? "").trim();
  if (!body) throw new HttpError(400, "Write a message first.");
  if (body.length > 500) throw new HttpError(400, "Message must be 500 characters or fewer.");
  const ids = Array.isArray(input.athleteIds) ? [...new Set(input.athleteIds.map(Number).filter(Number.isInteger))].slice(0, 500) : [];
  if (!ids.length) throw new HttpError(400, "Select at least one athlete.");
  // Only athletes on this coach's team, whatever the client sent.
  const team = await query("SELECT athleteId FROM CoachAthlete WHERE coachId = ? AND status = 'active' AND athleteId IN (?)", [coach.id, ids]);
  const targets = team.map((r) => r.athleteId);
  if (!targets.length) throw new HttpError(404, "None of those athletes are on your team.");
  const devices = await query("SELECT token FROM DeviceToken WHERE userId IN (?)", [targets]);
  const tokens = devices.map((d) => d.token);
  const configured = pushConfigured();
  const r = configured ? await sendPush(tokens, { title: coach.name, body, data: { type: "coach_message" } }) : { sent: 0, failed: 0, errors: [] };
  return json({ configured, athletes: targets.length, devices: tokens.length, sent: r.sent, failed: r.failed, errors: r.errors });
});
