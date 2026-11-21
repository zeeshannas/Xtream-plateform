"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { api, getToken, setToken } from "@/lib/api-client";
import Avatar from "./Avatar";

const NAV = [
  { href: "/", label: "Home", icon: "▦", exact: true },
  { href: "/athletes", label: "Athletes", icon: "◉" },
  { href: "/message", label: "Message", icon: "✦" },
  { href: "/profile", label: "Settings", icon: "⚙" },
];

export default function DashboardShell({ children }) {
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState(null);
  const [copied, setCopied] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!getToken()) { router.replace("/login"); return; }
    setReady(true);
    let live = true;
    const load = () => api.profile().then((p) => live && setProfile(p)).catch(() => {});
    load();
    window.addEventListener("coach-profile-updated", load);
    return () => { live = false; window.removeEventListener("coach-profile-updated", load); };
  }, [router]);

  const logout = () => { setToken(null); router.push("/login"); };
  const toggleTheme = () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("coach_theme", next); } catch { /* ignore */ }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(profile.inviteCode); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ }
  };
  const active = (n) => (n.exact ? pathname === n.href : pathname === n.href || pathname.startsWith(n.href + "/"));

  if (!ready) return null;

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand"><img className="brand-logo" src="/logo.png" alt="" /> Xtreme Forge Coach</div>
        <nav className="nav">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={active(n) ? "active" : ""}><span className="nav-ico">{n.icon}</span>{n.label}</Link>
          ))}
        </nav>
        <div className="spacer" />
        <Link href="/profile" className="me" title="Settings">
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
        <main className="main">{children}</main>
      </div>
    </div>
  );
}
