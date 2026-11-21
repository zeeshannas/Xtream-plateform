import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { api, setToken } from "../api.js";
import Avatar from "./Avatar.jsx";

const NAV = [
  { to: "/", label: "Home", icon: "▦", end: true },
  { to: "/athletes", label: "Athletes", icon: "◉" },
  { to: "/message", label: "Message", icon: "✦" },
  { to: "/profile", label: "Settings", icon: "⚙" },
];

export default function Layout() {
  const [profile, setProfile] = useState(null);
  const [copied, setCopied] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let live = true;
    const load = () => api.profile().then((p) => live && setProfile(p)).catch(() => {});
    load();
    window.addEventListener("coach-profile-updated", load);
    return () => { live = false; window.removeEventListener("coach-profile-updated", load); };
  }, []);

  const logout = () => { setToken(null); navigate("/login"); };
  const toggleTheme = () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("coach_theme", next); } catch { /* ignore */ }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(profile.inviteCode); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ }
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><img className="brand-logo" src="/logo.png" alt="" /> Xtreme Forge Coach</div>
        <nav className="nav">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}><span className="nav-ico">{n.icon}</span>{n.label}</NavLink>
          ))}
        </nav>
        <div className="spacer" />
        <Link to="/profile" className="me" title="Settings">
          <Avatar name={profile?.name} url={profile?.avatarUrl} />
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 700 }}>{profile?.name}</div>
            <small className="muted">{profile?.email}</small>
          </div>
        </Link>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn small" onClick={toggleTheme}>Theme</button>
          <button className="btn small" onClick={logout}>Log out</button>
        </div>
      </aside>
      <div className="content">
        <header className="topbar">
          {profile && (
            <div className="code-pill">
              <span className="muted">Your invite code</span>
              <strong>{profile.inviteCode}</strong>
              <button className="btn small primary" onClick={copy}>{copied ? "Copied ✓" : "Copy"}</button>
            </div>
          )}
        </header>
        <main className="main"><Outlet /></main>
      </div>
    </div>
  );
}
