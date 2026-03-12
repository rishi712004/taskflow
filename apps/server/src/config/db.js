import pg from "pg";
import { env } from "./env.js";

const { Pool } = pg;

const pool = new Pool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  max: 20,                  // max connections in pool
  idleTimeoutMillis: 30000, // close idle connections after 30s
  connectionTimeoutMillis: 2000, // fail fast if can't connect
});

// Test connection on startup
pool.connect((err, client, release) => {
  if (err) {
    console.error("❌ PostgreSQL connection failed:", err.message);
    process.exit(1);
  }
  console.log("✅ PostgreSQL connected successfully");
  release();
});

// Graceful shutdown
process.on("SIGINT", async () => {
  await pool.end();
  console.log("🔌 PostgreSQL pool closed");
  process.exit(0);
});

export const query = (text, params) => pool.query(text, params);
export const getClient = () => pool.connect();
export default pool;