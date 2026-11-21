"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api-client";
import Avatar from "@/components/Avatar";
import NotifyForm from "@/components/NotifyForm";

export default function Message() {
  const [athletes, setAthletes] = useState(null);
  const [picked, setPicked] = useState(new Set());
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  useEffect(() => { api.athletes().then((r) => setAthletes(r.athletes)).catch((e) => setError(e.message)); }, []);

  const shown = useMemo(() => {
    const all = athletes ?? [];
    const q = search.trim().toLowerCase();
    return q ? all.filter((a) => a.fullName.toLowerCase().includes(q) || a.email.toLowerCase().includes(q)) : all;
  }, [athletes, search]);
  const toggle = (id) => setPicked((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const allShownPicked = shown.length > 0 && shown.every((a) => picked.has(a.id));
  const toggleAll = () => setPicked((s) => {
    const n = new Set(s);
    shown.forEach((a) => (allShownPicked ? n.delete(a.id) : n.add(a.id)));
    return n;
  });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Message</h1>
          <p className="muted">Send one message as a notification to the athletes you pick. They get it on their phone.</p>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="notify-cols">
        <div className="card">
          <h3>{picked.size ? `${picked.size} athlete${picked.size === 1 ? "" : "s"} selected` : "No one selected"}</h3>
          <NotifyForm athleteIds={[...picked]} />
        </div>
        <div className="card">
          <div className="pick-head">
            <input className="input" placeholder="Search athletes" value={search} onChange={(e) => setSearch(e.target.value)} />
            <button type="button" className="btn small" onClick={toggleAll}>{allShownPicked ? "Clear" : "Select all"}</button>
          </div>
          <div className="picker">
            {shown.map((a) => (
              <label key={a.id} className={`pick${picked.has(a.id) ? " on" : ""}`}>
                <input type="checkbox" checked={picked.has(a.id)} onChange={() => toggle(a.id)} />
                <Avatar name={a.fullName} url={a.avatarUrl} />
                <span className="grow"><b>{a.fullName}</b><small className="muted"> {a.email}</small></span>
                {!a.lastLoginAt && <span className="pill warn">Pending</span>}
              </label>
            ))}
            {athletes && !shown.length && <p className="muted">No athletes found.</p>}
          </div>
        </div>
      </div>
    </>
  );
}
