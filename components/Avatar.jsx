"use client";

export default function Avatar({ name, url, large, xl }) {
  const initial = (name || "?").trim().charAt(0).toUpperCase();
  return (
    <div className={`avatar${large ? " lg" : ""}${xl ? " xl" : ""}`}>
      {url ? <img src={url} alt="" onError={(e) => (e.currentTarget.style.display = "none")} /> : initial}
    </div>
  );
}
