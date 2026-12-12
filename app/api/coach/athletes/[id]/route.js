import { one, query } from "@/lib/db";
import { json, route } from "@/lib/http";
import { linkOf } from "@/lib/coach";
import { signUrl } from "@/lib/gcs";

export const GET = route(async ({ params, coach }) => {
  const athleteId = Number(params.id);
  const link = await linkOf(coach.id, athleteId);
  const athlete = await one("SELECT id, fullName, email, avatarUrl, createdAt, lastLoginAt, timezone FROM `User` WHERE id = ?", [athleteId]);
  athlete.avatarUrl = await signUrl(athlete.avatarUrl);
  const profile = await one("SELECT * FROM Profile WHERE userId = ?", [athleteId]);
  const streak = await one("SELECT * FROM Streak WHERE userId = ?", [athleteId]);
  const dailyReports = await query("SELECT * FROM DailyReport WHERE userId = ? ORDER BY date DESC LIMIT 14", [athleteId]);
  const recentWorkouts = await query(
    `SELECT id, planTitle, date, durationSeconds, caloriesBurned, completedAt FROM WorkoutSession
     WHERE userId = ? AND status = 'completed' ORDER BY startedAt DESC LIMIT 10`,
    [athleteId],
  );
  return json({ athlete: { ...athlete, profile, streak }, joinedAt: link.joinedAt, dailyReports, recentWorkouts });
});

export const DELETE = route(async ({ params, coach }) => {
  const link = await linkOf(coach.id, Number(params.id));
  await query("DELETE FROM CoachAthlete WHERE id = ?", [link.id]);
  return json({ success: true });
});
