"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import Avatar from "@/components/Avatar";
import AddAthlete from "@/components/AddAthlete";
import { ago, goalLabel } from "@/lib/format";

export default function Athletes() {
  const [athletes, setAthletes] = useState(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => {
      api.athletes(search).then((r) => setAthletes(r.athletes)).catch((e) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [search, reload]);

  const all = athletes ?? [];

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Athletes</h1>
          <p className="muted">{athletes ? `${all.length} on your team` : "Loading…"}</p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <input className="input" style={{ width: 260 }} placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
          <button className="btn primary" onClick={() => setAdding(true)}>+ Add athlete</button>
        </div>
      </div>

      {error && <div className="error">{error}</div>}
      {athletes && !all.length && (
        <div className="card empty">
          <h3>{search ? "No athletes match your search" : "No athletes yet"}</h3>
          {!search && <p className="muted">Add an athlete, or share your invite code (top right).</p>}
        </div>
      )}

      <div className="grid">
        {all.map((a) => (
          <Link key={a.id} href={`/athletes/${a.id}`} className="card a-card">
            <div className="a-photo"><Avatar xl name={a.fullName} url={a.avatarUrl} /></div>
            <div className="a-name">{a.fullName}</div>
            <div className="muted a-sub">{a.email}</div>
            <span className={`pill ${a.lastLoginAt ? "ok" : "warn"}`}>{a.lastLoginAt ? "Joined" : "Pending"}</span>
            <div className="a-meta">
              <span>🔥 {a.streak ?? 0}<small>streak</small></span>
              <span>{a.totalWorkouts ?? 0}<small>workouts</small></span>
              <span>{a.lastLoginAt ? ago(a.lastLoginAt) : "—"}<small>last seen</small></span>
            </div>
            {a.fitnessGoal && <div className="a-goal">{goalLabel(a.fitnessGoal)}</div>}
          </Link>
        ))}
      </div>
      {adding && <AddAthlete onClose={() => setAdding(false)} onAdded={() => setReload((n) => n + 1)} />}
    </>
  );
}
