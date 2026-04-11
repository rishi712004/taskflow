import pg from "pg";
const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false, // ✅ required for Supabase
  },
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
});

// Test connection on startup
pool.connect((err, client, release) => {
  if (err) {
    console.error("❌ PostgreSQL connection failed:", err.message);
    return; // ❌ DON'T crash app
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
