import "dotenv/config";
import mysql from "mysql2/promise";

// Same MySQL database the Extreme Forge app API uses (DATABASE_URL).
export const pool = mysql.createPool({
  uri: process.env.DATABASE_URL,
  // The host caps new connections per hour, so keep few sockets and keep them alive instead of reconnecting.
  connectionLimit: 4,
  maxIdle: 4,
  idleTimeout: 600000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 10000,
  dateStrings: false,
  timezone: "Z",
});

export const query = async (sql, params = []) => (await pool.query(sql, params))[0];
export const one = async (sql, params = []) => (await query(sql, params))[0] ?? null;
