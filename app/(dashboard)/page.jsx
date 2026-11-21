"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api-client";
import Avatar from "@/components/Avatar";
import AddAthlete from "@/components/AddAthlete";
import { ago } from "@/lib/format";

export default function Home() {
  const [athletes, setAthletes] = useState(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    api.athletes().then((r) => setAthletes(r.athletes)).catch((e) => setError(e.message));
  }, [reload]);

  const all = athletes ?? [];
  const joined = all.filter((a) => a.lastLoginAt);
  const pending = all.filter((a) => !a.lastLoginAt);
  const today = new Date().toISOString().slice(0, 10);
  const activeToday = all.filter((a) => a.lastActiveDate === today).length;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Home</h1>
          <p className="muted">Your athletes at a glance.</p>
        </div>
        <button className="btn primary" onClick={() => setAdding(true)}>+ Add athlete</button>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="stats">
        <div className="card stat"><div className="muted">Total athletes</div><div className="num">{all.length}</div></div>
        <div className="card stat"><div className="muted">Joined</div><div className="num">{joined.length}</div><small className="muted">Signed in to the app</small></div>
        <div className="card stat"><div className="muted">Pending</div><div className="num warn-num">{pending.length}</div><small className="muted">Not joined yet</small></div>
        <div className="card stat"><div className="muted">Active today</div><div className="num">{activeToday}</div></div>
      </div>

      <div className="card" style={{ marginBottom: 14 }}>
        <div className="sec-head">
          <h3>Your athletes</h3>
          <Link href="/athletes" className="btn small">View all</Link>
        </div>
        {all.length ? (
          <div className="strip">
            {all.slice(0, 8).map((a) => (
              <Link key={a.id} href={`/athletes/${a.id}`} className="strip-item">
                <Avatar xl name={a.fullName} url={a.avatarUrl} />
                <div className="strip-name">{a.fullName}</div>
                <span className={`pill ${a.lastLoginAt ? "ok" : "warn"}`}>{a.lastLoginAt ? "Joined" : "Pending"}</span>
              </Link>
            ))}
          </div>
        ) : <p className="muted">{athletes ? "No athletes yet. Add your first athlete to get started." : "Loading…"}</p>}
      </div>

      <div className="card">
        <h3>Pending athletes</h3>
        {pending.length ? (
          <div className="prows">
            {pending.map((a) => (
              <Link key={a.id} href={`/athletes/${a.id}`} className="prow">
                <Avatar name={a.fullName} url={a.avatarUrl} />
                <div className="grow"><div className="name">{a.fullName}</div><small className="muted">{a.email}</small></div>
                <span className="pill warn">Not joined</span>
                <small className="muted">added {ago(a.joinedAt)}</small>
              </Link>
            ))}
          </div>
        ) : <p className="muted">{athletes ? "Everyone has joined." : "Loading…"}</p>}
      </div>
      {adding && <AddAthlete onClose={() => setAdding(false)} onAdded={() => setReload((n) => n + 1)} />}
    </>
  );
}
