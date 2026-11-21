import { one, query } from "@/lib/db";
import { json, route } from "@/lib/http";
import { linkOf } from "@/lib/coach";

// Everything an athlete does in the app, for the tabs on the athlete detail page.
export const GET = route(async ({ params, coach }) => {
  const athleteId = Number(params.id);
  await linkOf(coach.id, athleteId);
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
  return json({
    workouts: { sessions, plans, custom },
    exercises,
    challenges: { history: challenges, community },
    diet: { plans: dietPlans, days: dietDays, logs: dietLogs },
    cbt: { program: cbtProgram, completed: cbt },
  });
});
