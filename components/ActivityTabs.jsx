"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api-client";
import { ago, minutes } from "@/lib/format";

const TABS = ["Overview", "Workouts", "Exercises", "Challenges", "Diet", "CBT"];

const label = (v) => (v ? String(v).replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) : "—");
const day = (v) => (v ? new Date(v).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) : "—");
const Status = ({ value }) => {
  const ok = ["completed", "active"].includes(value);
  return <span className={`pill ${ok ? "ok" : value === "abandoned" ? "warn" : ""}`}>{label(value)}</span>;
};
const Empty = ({ children }) => <p className="muted">{children}</p>;

function Table({ head, rows, empty }) {
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <div className="table-wrap">
      <table>
        <thead><tr>{head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={r.key ?? i}>{r.cells.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function Workouts({ d }) {
  const { sessions, plans, custom } = d.workouts;
  return (
    <div className="stack">
      <div className="card">
        <h3>Workout plans</h3>
        <Table empty="No workout plans started yet."
          head={["Plan", "Level", "Status", "Day", "Started"]}
          rows={plans.map((p) => ({ key: p.id, cells: [p.title, label(p.difficulty), <Status value={p.status} />, p.currentDayNumber, day(p.startedAt)] }))} />
      </div>
      <div className="card">
        <h3>Recent sessions</h3>
        <Table empty="No workout sessions yet."
          head={["Workout", "Date", "Status", "Time", "Kcal"]}
          rows={sessions.map((s) => ({ key: s.id, cells: [s.planTitle || "Workout", s.date, <Status value={s.status} />, minutes(s.durationSeconds), s.caloriesBurned ?? "—"] }))} />
      </div>
      <div className="card">
        <h3>Custom workouts</h3>
        <Table empty="No custom workouts created."
          head={["Name", "Level", "Planned", "Created"]}
          rows={custom.map((w) => ({ key: w.id, cells: [w.name, label(w.level), `${w.plannedMinutes ?? 0} min`, day(w.createdAt)] }))} />
      </div>
    </div>
  );
}

function Exercises({ d }) {
  return (
    <div className="card">
      <h3>Recent exercises</h3>
      <Table empty="No exercise logs yet."
        head={["Exercise", "Workout", "Date", "Sets", "Reps", "Time", "Status"]}
        rows={d.exercises.map((e) => ({ key: e.id, cells: [e.name, e.planTitle || "—", e.date, e.setsCompleted ?? "—", e.repsCompleted ?? "—", e.durationSeconds ? `${e.durationSeconds}s` : "—", <Status value={e.status} />] }))} />
    </div>
  );
}

function Challenges({ d }) {
  const { history, community } = d.challenges;
  const done = history.filter((c) => c.status === "completed").length;
  return (
    <div className="stack">
      <div className="card">
        <h3>Challenges <small className="muted">· {done} completed</small></h3>
        <Table empty="No challenges taken yet."
          head={["Challenge", "Status", "Completed"]}
          rows={history.map((c) => ({ key: c.id, cells: [c.name, <Status value={c.status} />, c.completedAt ? ago(c.completedAt) : "—"] }))} />
      </div>
      <div className="card">
        <h3>Community weekly challenges</h3>
        <Table empty="No community challenge entries."
          head={["Challenge", "Entry", "For day", "Logged"]}
          rows={community.map((c) => ({ key: c.id, cells: [c.title || "Challenge", c.label || c.value, c.forDay ?? "—", ago(c.createdAt)] }))} />
      </div>
    </div>
  );
}

function Diet({ d }) {
  const { plans, days, logs } = d.diet;
  return (
    <div className="stack">
      <div className="card">
        <h3>Diet plans</h3>
        <Table empty="No diet plan activated."
          head={["Plan", "Cuisine", "Status", "Progress", "Started"]}
          rows={plans.map((p) => ({ key: p.id, cells: [p.title, p.cuisine || "—", <Status value={p.status} />, `Day ${p.currentDay} / ${p.durationDays}`, day(p.startedAt)] }))} />
      </div>
      <div className="card">
        <h3>Daily intake</h3>
        <Table empty="No meals logged yet."
          head={["Date", "Meals", "Kcal", "Protein", "Carbs", "Fat"]}
          rows={days.map((x) => ({ key: x.date, cells: [x.date, x.meals, Math.round(x.calories), `${Math.round(x.protein)} g`, `${Math.round(x.carbs)} g`, `${Math.round(x.fat)} g`] }))} />
      </div>
      <div className="card">
        <h3>Recent meals</h3>
        <Table empty="No meals logged yet."
          head={["Date", "Meal", "Kcal", "Protein", "Carbs", "Fat"]}
          rows={logs.map((x) => ({ key: x.id, cells: [x.date, label(x.mealType), x.calories, `${x.protein} g`, `${x.carbs} g`, `${x.fat} g`] }))} />
      </div>
    </div>
  );
}

function Cbt({ d }) {
  const { program, completed } = d.cbt;
  const total = program?.totalDays ?? 0;
  const pct = total ? Math.min(100, Math.round((completed.length / total) * 100)) : 0;
  return (
    <div className="stack">
      <div className="card">
        <h3>{program?.title ?? "CBT program"}</h3>
        <p className="muted">{completed.length} of {total} days completed</p>
        <div className="bar"><div style={{ width: `${pct}%` }} /></div>
      </div>
      <div className="card">
        <h3>Completed days</h3>
        {completed.length ? (
          <div className="rows-list">
            {completed.map((c) => (
              <div key={c.dayNumber} className="cbt-row">
                <div className="cbt-day">Day {c.dayNumber}</div>
                <div className="grow">
                  <div className="name">{c.title}</div>
                  {c.reflection && <p className="muted cbt-reflection">“{c.reflection}”</p>}
                </div>
                <small className="muted">{ago(c.completedAt)}</small>
              </div>
            ))}
          </div>
        ) : <Empty>No CBT days completed yet.</Empty>}
      </div>
    </div>
  );
}

export default function ActivityTabs({ id, overview }) {
  const [tab, setTab] = useState("Overview");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setData(null); setError("");
    api.activity(id).then(setData).catch((e) => setError(e.message));
  }, [id]);

  const view = { Workouts: Workouts, Exercises: Exercises, Challenges: Challenges, Diet: Diet, CBT: Cbt }[tab];

  return (
    <>
      <div className="tabs">
        {TABS.map((t) => <button key={t} type="button" className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      {tab === "Overview" ? overview : error ? <div className="error">{error}</div> : !data ? <p className="muted">Loading…</p> : view({ d: data })}
    </>
  );
}
