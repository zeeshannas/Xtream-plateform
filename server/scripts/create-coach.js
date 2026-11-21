// Creates a coach (own login in the Coach table) and prints the invite code. Normally
// coaches are created in the admin panel; this is the command-line equivalent.
//   npm run create-coach -- <email> <password> "<Full Name>"
import "dotenv/config";
import bcrypt from "bcryptjs";
import { randomInt } from "node:crypto";
import { one, query, pool } from "../src/db.js";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code = () => "C-" + Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

const [emailArg, password, name] = process.argv.slice(2);
if (!emailArg || !password || !name) {
  console.error('Usage: npm run create-coach -- <email> <password> "<Full Name>"');
  process.exit(1);
}
if (password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}
const email = emailArg.toLowerCase();
if (await one("SELECT id FROM Coach WHERE email = ?", [email])) {
  console.error("A coach with that email already exists.");
  process.exit(1);
}
let inviteCode = code();
while (await one("SELECT id FROM Coach WHERE inviteCode = ?", [inviteCode])) inviteCode = code();
await query("INSERT INTO Coach (name, email, passwordHash, inviteCode) VALUES (?, ?, ?, ?)", [name, email, await bcrypt.hash(password, 12), inviteCode]);
console.log(`Coach ready: ${email}  invite code: ${inviteCode}`);
await pool.end();
