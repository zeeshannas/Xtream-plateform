"use client";

import { useState } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { api, getToken, setToken } from "@/lib/api-client";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  useEffect(() => { if (getToken()) router.replace("/"); }, [router]);


  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { token } = await api.login(email, password);
      setToken(token);
      router.replace("/");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <section className="login-hero">
        <div className="brand"><img className="brand-logo" src="/logo.png" alt="" /> Xtreme Forge Coach</div>
        <div className="login-copy">
          <h1>Train your athletes. <span>Track every rep.</span></h1>
          <p>See who has joined, follow their streaks and workouts, and send a message straight to their phone.</p>
        </div>
      </section>

      <section className="login-side">
        <form className="login-form" onSubmit={submit}>
          <div className="brand login-brand-mobile"><img className="brand-logo" src="/logo.png" alt="" /> Xtreme Forge Coach</div>
          <div>
            <h2>Welcome back, coach</h2>
            <p className="muted">Sign in to manage your athletes.</p>
          </div>
          <label className="field">Email
            <input className="input" type="email" autoComplete="username" placeholder="you@example.com" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">Password
            <div className="pw-wrap">
              <input className="input" type={show ? "text" : "password"} autoComplete="current-password" placeholder="Your password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="pw-toggle" onClick={() => setShow((v) => !v)}>{show ? "Hide" : "Show"}</button>
            </div>
          </label>
          {error && <div className="error">{error}</div>}
          <button className="btn primary login-btn" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
          <small className="muted login-foot">Your login is set by the Xtreme Forge admin.</small>
        </form>
      </section>
    </div>
  );
}
