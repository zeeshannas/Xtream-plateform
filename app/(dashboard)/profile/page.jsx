"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api-client";
import Avatar from "@/components/Avatar";

const refreshSidebar = () => window.dispatchEvent(new Event("coach-profile-updated"));

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState({ type: "", text: "" });
  const fileRef = useRef(null);

  useEffect(() => {
    api.profile().then((p) => {
      setProfile(p);
      setName(p.name);
      setAddress(p.address ?? "");
      setBio(p.bio ?? "");
    }).catch((e) => setMsg({ type: "error", text: e.message }));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg({ type: "", text: "" });
    try {
      const p = await api.updateProfile(name, bio, address);
      setProfile((prev) => ({ ...prev, ...p }));
      setMsg({ type: "ok", text: "Profile saved." });
      refreshSidebar();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const pickPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    setMsg({ type: "", text: "" });
    try {
      const { avatarUrl } = await api.uploadPhoto(file);
      setProfile((prev) => ({ ...prev, avatarUrl }));
      refreshSidebar();
    } catch (err) {
      setMsg({ type: "error", text: err.message });
    } finally {
      setUploading(false);
    }
  };

  if (!profile) return msg.text ? <div className="error">{msg.text}</div> : <p className="muted">Loading…</p>;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Settings</h1>
          <p className="muted">This is what your athletes see in the app.</p>
        </div>
      </div>
      <div style={{ maxWidth: 640 }}>
        <form className="card" style={{ display: "grid", gap: 16 }} onSubmit={save}>
          <div className="photo-row">
            <Avatar large name={profile.name} url={profile.avatarUrl} />
            <div style={{ display: "grid", gap: 6 }}>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pickPhoto} />
              <button type="button" className="btn small" disabled={uploading} onClick={() => fileRef.current.click()}>
                {uploading ? "Uploading…" : "Change photo"}
              </button>
              <small className="muted">JPG, PNG or WebP, up to 5 MB</small>
            </div>
          </div>
          <label className="field">Full name
            <input className="input" required minLength={2} maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="field">Email (your login — contact the admin to change it)
            <input className="input" value={profile.email} disabled />
          </label>
          <label className="field">Address
            <input className="input" maxLength={255} value={address} onChange={(e) => setAddress(e.target.value)} />
          </label>
          <label className="field">Bio
            <textarea className="input" maxLength={300} value={bio} onChange={(e) => setBio(e.target.value)} />
          </label>
          {msg.text && <div className={msg.type === "error" ? "error" : "notice ok"}>{msg.text}</div>}
          <button className="btn primary" style={{ justifySelf: "start" }} disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
        </form>

      </div>
    </>
  );
}
