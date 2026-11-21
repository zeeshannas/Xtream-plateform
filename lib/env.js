// Hosting dashboards (Vercel etc.) keep quotes pasted around a value as part of the value, e.g.
// DATABASE_URL = "mysql://..." becomes the string "mysql://..." WITH the quotes. Strip a matching
// pair of wrapping quotes and whitespace so values work the same as in a local .env file.
for (const key of Object.keys(process.env)) {
  const v = process.env[key];
  if (typeof v !== "string") continue;
  const t = v.trim();
  const unquoted = t.length >= 2 && (t[0] === '"' || t[0] === "'") && t[t.length - 1] === t[0] ? t.slice(1, -1).trim() : t;
  if (unquoted !== v) process.env[key] = unquoted;
}
