export const ago = (value) => {
  if (!value) return "Never";
  const s = Math.max(0, (Date.now() - new Date(value).getTime()) / 1000);
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)}d ago`;
  return new Date(value).toLocaleDateString();
};

export const time = (value) =>
  new Date(value).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

export const minutes = (seconds) => `${Math.round((seconds || 0) / 60)} min`;

export const goalLabel = (g) => (g ? g.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase()) : "—");
