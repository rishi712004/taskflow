import dotenv from "dotenv";
dotenv.config();

const required = (key) => {
  const value = process.env[key];
  if (!value) {
    console.error(`❌ Missing required environment variable: ${key}`);
    process.exit(1);
  }
  return value;
};

const optional = (key, fallback) => process.env[key] || fallback;

export const env = {
  // App
  NODE_ENV: optional("NODE_ENV", "development"),
  PORT: optional("PORT", 5000),
  CLIENT_URL: optional("CLIENT_URL", "http://localhost:3000"),

  // ✅ PostgreSQL (NEW CLEAN WAY)
  DATABASE_URL: required("DATABASE_URL"),

  // Redis
  REDIS_HOST: optional("REDIS_HOST", "localhost"),
  REDIS_PORT: optional("REDIS_PORT", 6379),
  REDIS_PASSWORD: optional("REDIS_PASSWORD", null),

  // Auth
  JWT_SECRET: required("JWT_SECRET"),
  JWT_EXPIRES_IN: optional("JWT_EXPIRES_IN", "7d"),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: optional("RATE_LIMIT_WINDOW_MS", 15 * 60 * 1000),
  RATE_LIMIT_MAX: optional("RATE_LIMIT_MAX", 100),
};
