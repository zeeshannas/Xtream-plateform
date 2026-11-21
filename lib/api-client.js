// Browser-side helper. The API lives in this same Next.js app under /api, so no base URL or CORS.
const BASE = "/api";
const KEY = "coach_token";

export const getToken = () => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};
export const setToken = (t) => {
  try { t ? localStorage.setItem(KEY, t) : localStorage.removeItem(KEY); } catch { /* storage blocked */ }
};

async function request(path, { method = "GET", body, raw } = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        "Content-Type": raw ? raw.type : "application/json",
        ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
      },
      body: raw ?? (body ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new Error("Cannot reach the server. Is it running?");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== "/auth/login") {
    setToken(null);
    window.location.assign("/login");
  }
  if (!res.ok) throw new Error(data.message || "Request failed.");
  return data;
}

export const api = {
  login: (email, password) => request("/auth/login", { method: "POST", body: { email, password } }),
  profile: () => request("/coach/profile"),
  updateProfile: (name, bio, address) => request("/coach/profile", { method: "PUT", body: { name, bio, address } }),
  uploadPhoto: (file) => request("/coach/profile/photo", { method: "PUT", raw: file }),
  athletes: (search = "") => request(`/coach/athletes?search=${encodeURIComponent(search)}`),
  addAthlete: (data) => request("/coach/athletes", { method: "POST", body: data }),
  athlete: (id) => request(`/coach/athletes/${id}`),
  activity: (id) => request(`/coach/athletes/${id}/activity`),
  notify: (athleteIds, body) => request("/coach/notify", { method: "POST", body: { athleteIds, body } }),
  removeAthlete: (id) => request(`/coach/athletes/${id}`, { method: "DELETE" }),
};
