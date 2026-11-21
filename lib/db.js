import "./env";
import mysql from "mysql2/promise";

// One shared pool for the whole app, created on first use (not on import) so `next build`
// works without DATABASE_URL. Kept on globalThis so dev hot-reload does not open a new pool each
// time. The host caps new connections per hour, so keep few sockets and keep them alive.
export function getPool() {
  const g = globalThis;
  if (!g.__coachPool) {
    if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
    g.__coachPool = mysql.createPool({
      uri: process.env.DATABASE_URL,
      connectionLimit: 4,
      maxIdle: 4,
      idleTimeout: 600000,
      enableKeepAlive: true,
      keepAliveInitialDelay: 10000,
      dateStrings: false,
      timezone: "Z",
    });
  }
  return g.__coachPool;
}

export const query = async (sql, params = []) => (await getPool().query(sql, params))[0];
export const one = async (sql, params = []) => (await query(sql, params))[0] ?? null;
