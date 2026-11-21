"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";

const CHARS = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const generate = () => {
  const bytes = crypto.getRandomValues(new Uint32Array(10));
  return Array.from(bytes, (n) => CHARS[n % CHARS.length]).join("");
};

const GENDERS = [["male", "Male"], ["female", "Female"], ["other", "Other"]];
const GOALS = [["lose_weight", "Lose weight"], ["build_muscle", "Build muscle"], ["stay_active", "Stay active"]];
const ACTIVITY = [["sedentary", "Sedentary"], ["lightly_active", "Lightly active"], ["moderately_active", "Moderately active"], ["very_active", "Very active"]];

const EMPTY = { age: "", gender: "", heightCm: "", weightKg: "", fitnessGoal: "", activityLevel: "", calorieGoal: "", hasInjury: false, injuryDetails: "" };

function Copyable({ label, value }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* ignore */ }
  };
  return (
    <div className="cred">
      <small className="muted">{label}</small>
      <div className="val"><span>{value}</span><button type="button" className="btn small" onClick={copy}>{done ? "Copied" : "Copy"}</button></div>
    </div>
  );
}

const Select = ({ label, value, onChange, options }) => (
  <label className="field">{label}
    <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Select</option>
      {options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  </label>
);

export default function AddAthlete({ onClose, onAdded }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [p, setP] = useState(EMPTY);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const set = (k) => (v) => setP((prev) => ({ ...prev, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const r = await api.addAthlete({ email: email.trim(), password, fullName: fullName.trim(), profile: p });
      setResult(r);
      onAdded();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      {result ? (
        <div className="dialog">
          <h2>Athlete added</h2>
          <div className={`notice ${result.emailSent ? "ok" : "warn"}`}>
            {result.emailSent
              ? `Login details were emailed to ${result.athlete.email}.`
              : "The email could not be sent. Share these details with the athlete yourself."}
          </div>
          <Copyable label="Email" value={result.athlete.email} />
          <Copyable label="Password (shown only now)" value={result.password} />
          <Copyable label="Your invite code" value={result.inviteCode} />
          <button className="btn primary" onClick={onClose}>Done</button>
        </div>
      ) : (
        <form className="dialog wide" onSubmit={submit}>
          <h2>Add athlete</h2>
          <p className="muted">Creates their app account on your team and emails them their login and your coach code. Only email and password are required.</p>

          <label className="field">Email <span className="req">required</span>
            <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">Password <span className="req">required</span>
            <div className="row">
              <input className="input" type={show ? "text" : "password"} required minLength={8} maxLength={72} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="btn" onClick={() => setShow((v) => !v)}>{show ? "Hide" : "Show"}</button>
              <button type="button" className="btn" onClick={() => { setPassword(generate()); setShow(true); }}>Generate</button>
            </div>
          </label>

          <div className="form-sep">Athlete profile <small className="muted">(optional)</small></div>
          <label className="field">Full name
            <input className="input" maxLength={100} placeholder="Taken from the email if left empty" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </label>
          <div className="form-grid">
            <label className="field">Age
              <input className="input" type="number" min={10} max={100} value={p.age} onChange={(e) => set("age")(e.target.value)} />
            </label>
            <Select label="Gender" value={p.gender} onChange={set("gender")} options={GENDERS} />
            <label className="field">Height (cm)
              <input className="input" type="number" min={100} max={250} step="0.1" value={p.heightCm} onChange={(e) => set("heightCm")(e.target.value)} />
            </label>
            <label className="field">Weight (kg)
              <input className="input" type="number" min={25} max={300} step="0.1" value={p.weightKg} onChange={(e) => set("weightKg")(e.target.value)} />
            </label>
            <Select label="Goal" value={p.fitnessGoal} onChange={set("fitnessGoal")} options={GOALS} />
            <Select label="Activity level" value={p.activityLevel} onChange={set("activityLevel")} options={ACTIVITY} />
            <label className="field">Calorie goal (kcal)
              <input className="input" type="number" min={800} max={8000} value={p.calorieGoal} onChange={(e) => set("calorieGoal")(e.target.value)} />
            </label>
            <label className="field check">
              <span>Injury</span>
              <span className="check-row"><input type="checkbox" checked={p.hasInjury} onChange={(e) => set("hasInjury")(e.target.checked)} /> Has an injury</span>
            </label>
          </div>
          {p.hasInjury && (
            <label className="field">Injury details
              <textarea className="input" rows={2} maxLength={500} value={p.injuryDetails} onChange={(e) => set("injuryDetails")(e.target.value)} />
            </label>
          )}
          <small className="muted">Age, gender, height, weight, goal and activity level are saved together: fill all six or leave them all empty.</small>

          {error && <div className="error">{error}</div>}
          <div className="row" style={{ justifyContent: "flex-end" }}>
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button className="btn primary" disabled={busy}>{busy ? "Adding…" : "Add athlete"}</button>
          </div>
        </form>
      )}
    </div>
  );
}
