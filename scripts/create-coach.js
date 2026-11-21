// Creates a coach (own login in the Coach table) and prints the invite code.
//   npm run create-coach -- <email> <password> "<Full Name>"
require("dotenv").config();
const bcrypt = require("bcryptjs");
const { randomInt } = require("node:crypto");
const mysql = require("mysql2/promise");

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code = () => "C-" + Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

(async () => {
  const [emailArg, password, name] = process.argv.slice(2);
  if (!emailArg || !password || !name) throw new Error('Usage: npm run create-coach -- <email> <password> "<Full Name>"');
  if (password.length < 8) throw new Error("Password must be at least 8 characters.");
  const pool = mysql.createPool({ uri: process.env.DATABASE_URL, connectionLimit: 1 });
  const one = async (sql, p) => (await pool.query(sql, p))[0][0];
  const email = emailArg.toLowerCase();
  if (await one("SELECT id FROM Coach WHERE email = ?", [email])) throw new Error("A coach with that email already exists.");
  let inviteCode = code();
  while (await one("SELECT id FROM Coach WHERE inviteCode = ?", [inviteCode])) inviteCode = code();
  await pool.query("INSERT INTO Coach (name, email, passwordHash, inviteCode) VALUES (?, ?, ?, ?)", [name, email, await bcrypt.hash(password, 12), inviteCode]);
  console.log(`Coach ready: ${email}  invite code: ${inviteCode}`);
  await pool.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
