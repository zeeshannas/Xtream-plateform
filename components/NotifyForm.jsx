"use client";

import { useState } from "react";
import { api } from "@/lib/api-client";

// Textarea + send button. `athleteIds` is whoever should receive the notification.
export default function NotifyForm({ athleteIds, label }) {
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const send = async (e) => {
    e.preventDefault();
    if (!athleteIds.length) return setError("Select at least one athlete.");
    setBusy(true); setError(""); setResult(null);
    try {
      const r = await api.notify(athleteIds, body.trim());
      setResult(r);
      if (r.sent > 0) setBody("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  let note = null;
  if (result) {
    if (!result.configured) note = { cls: "warn", text: "Push notifications are not set up on the server yet (Firebase key missing). Nothing was sent." };
    else if (!result.devices) note = { cls: "warn", text: "These athletes have not opened the app on a phone yet, so there is no device to notify." };
    else note = { cls: result.sent ? "ok" : "warn", text: `Notification sent to ${result.sent} device${result.sent === 1 ? "" : "s"}${result.failed ? `, ${result.failed} failed` : ""}.${result.errors?.length ? ` Reason: ${result.errors.join(", ")}` : ""}` };
  }

  return (
    <form onSubmit={send} className="notify-form">
      <label className="field">{label ?? "Message"}
        <textarea className="input" rows={4} maxLength={500} required value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your message…" />
      </label>
      <div className="notify-foot">
        <small className="muted">{body.length}/500</small>
        <button className="btn primary" disabled={busy || !body.trim() || !athleteIds.length}>
          {busy ? "Sending…" : `Send notification${athleteIds.length > 1 ? ` (${athleteIds.length})` : ""}`}
        </button>
      </div>
      {error && <div className="error">{error}</div>}
      {note && <div className={`notice ${note.cls}`}>{note.text}</div>}
    </form>
  );
}
