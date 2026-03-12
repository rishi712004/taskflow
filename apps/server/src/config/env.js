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

  // PostgreSQL
  DB_HOST: optional("DB_HOST", "localhost"),
  DB_PORT: optional("DB_PORT", 5432),
  DB_USER: required("DB_USER"),
  DB_PASSWORD: optional("DB_PASSWORD", ""),
  DB_NAME: required("DB_NAME"),

  // Redis
  REDIS_HOST: optional("REDIS_HOST", "localhost"),
  REDIS_PORT: optional("REDIS_PORT", 6379),
  REDIS_PASSWORD: optional("REDIS_PASSWORD", null),

  // Auth
  JWT_SECRET: required("JWT_SECRET"),
  JWT_EXPIRES_IN: optional("JWT_EXPIRES_IN", "7d"),

  // Rate Limiting
  RATE_LIMIT_WINDOW_MS: optional("RATE_LIMIT_WINDOW_MS", 15 * 60 * 1000), // 15 mins
  RATE_LIMIT_MAX: optional("RATE_LIMIT_MAX", 100),
};