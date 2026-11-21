// Creates the Coach and CoachAthlete tables in the shared database. Additive and idempotent.
//   npm run setup-db
require("dotenv").config();
const fs = require("node:fs");
const path = require("node:path");
const mysql = require("mysql2/promise");

(async () => {
  const pool = mysql.createPool({ uri: process.env.DATABASE_URL, connectionLimit: 1 });
  const sql = fs.readFileSync(path.join(__dirname, "..", "schema.sql"), "utf8")
    .split("\n").filter((l) => !l.trim().startsWith("--")).join("\n");
  for (const statement of sql.split(";").map((s) => s.trim()).filter(Boolean)) await pool.query(statement);
  console.log("done");
  await pool.end();
})().catch((e) => { console.error(e.message); process.exit(1); });
