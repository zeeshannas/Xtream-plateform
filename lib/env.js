// Hosting dashboards (Vercel etc.) keep quotes pasted around a value as part of the value, e.g.
// DATABASE_URL = "mysql://..." becomes the string "mysql://..." WITH the quotes. Docs/chat apps also
// turn quotes into curly “smart” quotes. Strip wrapping quotes (straight or curly, even mismatched)
// and whitespace so values work the same as in a local .env file.
const QUOTES = "\"'“”‘’`";
for (const key of Object.keys(process.env)) {
  const v = process.env[key];
  if (typeof v !== "string") continue;
  let t = v.trim();
  while (t.length >= 2 && QUOTES.includes(t[0]) && QUOTES.includes(t[t.length - 1])) t = t.slice(1, -1).trim();
  // Curly quotes inside pasted JSON (e.g. the Firebase service account) -> straight quotes.
  if (t.startsWith("{")) t = t.replace(/[“”]/g, '"');
  if (t !== v) process.env[key] = t;
}
