"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api-client";
import ActivityTabs from "@/components/ActivityTabs";
import NotifyForm from "@/components/NotifyForm";
import Avatar from "@/components/Avatar";
import { ago, goalLabel, minutes } from "@/lib/format";

const Item = ({ label, children }) => (
  <div><dt>{label}</dt><dd>{children ?? "—"}</dd></div>
);

export default function AthleteDetail() {
  const { id } = useParams();
  const router = useRouter();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setData(null);
    api.athlete(id).then(setData).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="error">{error}</div>;
  if (!data) return <p className="muted">Loading…</p>;

  const { athlete: s, dailyReports, recentWorkouts } = data;
  const p = s.profile;
  const remove = async () => {
    if (!confirm(`Remove ${s.fullName} from your team?`)) return;
    await api.removeAthlete(id);
    router.push("/athletes");
  };

  return (
    <>
      <Link href="/athletes" className="back">← Back to athletes</Link>
      <div className="hero">
        <Avatar large name={s.fullName} url={s.avatarUrl} />
        <div className="grow">
          <h1>{s.fullName}</h1>
          <p className="muted">{s.email} · joined your team {ago(data.joinedAt)} · last seen {ago(s.lastLoginAt)}</p>
        </div>
        <button className="btn danger" onClick={remove}>Remove</button>
      </div>

      <div className="stats">
        <div className="card stat"><div className="muted">Current streak</div><div className="num">{s.streak?.currentStreakCount ?? 0}</div></div>
        <div className="card stat"><div className="muted">Longest streak</div><div className="num">{s.streak?.longestStreakCount ?? 0}</div></div>
        <div className="card stat"><div className="muted">Total workouts</div><div className="num">{s.streak?.totalWorkoutsCount ?? 0}</div></div>
      </div>

      <div className="card" style={{ marginBottom: 14 }}>
        <h3>Send notification</h3>
        <NotifyForm athleteIds={[s.id]} label={`Message to ${s.fullName}`} />
      </div>

      <ActivityTabs id={id} overview={
      <div className="cols">
        <div className="card">
          <h3>Profile</h3>
          {p ? (
            <dl className="kv" style={{ margin: 0 }}>
              <Item label="Age">{p.age}</Item>
              <Item label="Gender">{p.gender}</Item>
              <Item label="Height">{p.heightCm} cm</Item>
              <Item label="Weight">{p.weightKg} kg</Item>
              <Item label="Goal">{goalLabel(p.fitnessGoal)}</Item>
              <Item label="Activity level">{goalLabel(p.activityLevel)}</Item>
              <Item label="Injury">{p.hasInjury ? p.injuryDetails || "Yes" : "None"}</Item>
              <Item label="Calorie goal">{p.calorieGoal ? `${p.calorieGoal} kcal` : null}</Item>
            </dl>
          ) : <p className="muted">This athlete hasn't finished their profile yet.</p>}
        </div>

        <div className="card">
          <h3>Recent workouts</h3>
          {recentWorkouts.length ? (
            <table>
              <thead><tr><th>Workout</th><th>Date</th><th>Time</th><th>Kcal</th></tr></thead>
              <tbody>
                {recentWorkouts.map((w) => (
                  <tr key={w.id}><td>{w.planTitle || "Workout"}</td><td>{w.date}</td><td>{minutes(w.durationSeconds)}</td><td>{w.caloriesBurned ?? "—"}</td></tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted">No completed workouts yet.</p>}
        </div>

        <div className="card" style={{ gridColumn: "1 / -1" }}>
          <h3>Last 14 days</h3>
          {dailyReports.length ? (
            <table>
              <thead><tr><th>Date</th><th>Workouts</th><th>Active time</th><th>Calories</th><th>Water</th></tr></thead>
              <tbody>
                {dailyReports.map((d) => (
                  <tr key={d.id}><td>{d.date}</td><td>{d.workoutsCompleted}</td><td>{minutes(d.totalDurationSeconds)}</td><td>{d.caloriesBurned}</td><td>{d.waterIntakeMl} ml</td></tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted">No activity recorded yet.</p>}
        </div>
      </div>
      } />
    </>
  );
}
