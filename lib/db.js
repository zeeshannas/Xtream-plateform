import mysql from "mysql2/promise";

// One shared pool for the whole app (kept on globalThis so dev hot-reload does not open a new
// pool each time). The host caps new connections per hour, so keep few sockets and keep them alive.
const g = globalThis;
export const pool =
  g.__coachPool ??
  (g.__coachPool = mysql.createPool({
    uri: process.env.DATABASE_URL,
    connectionLimit: 4,
    maxIdle: 4,
    idleTimeout: 600000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    dateStrings: false,
    timezone: "Z",
  }));

export const query = async (sql, params = []) => (await pool.query(sql, params))[0];
export const one = async (sql, params = []) => (await query(sql, params))[0] ?? null;
