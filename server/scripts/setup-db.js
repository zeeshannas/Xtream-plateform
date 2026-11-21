// Creates the three coach tables (Coach, CoachStudent, CoachMessage) in the shared
// database. Additive and idempotent (CREATE TABLE IF NOT EXISTS).
//   npm run setup-db
import "dotenv/config";
import { readFileSync } from "node:fs";
import { pool } from "../src/db.js";

const sql = readFileSync(new URL("../schema.sql", import.meta.url), "utf8")
  .split("\n")
  .filter((l) => !l.trim().startsWith("--"))
  .join("\n");
for (const statement of sql.split(";").map((s) => s.trim()).filter(Boolean)) {
  await pool.query(statement);
}
console.log("done");
await pool.end();
