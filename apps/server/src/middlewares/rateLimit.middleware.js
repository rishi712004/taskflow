import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";

// ─── Helper to build limiter ─────────────────────────────────────
const buildLimiter = ({ windowMs, max, message }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,  // Return rate limit info in RateLimit-* headers
    legacyHeaders: false,    // Disable X-RateLimit-* headers
    skipSuccessfulRequests: false,
    keyGenerator: (req) => req.user?.id || req.ip, // per user if logged in, else per IP
    handler: (req, res) => {
      res.status(429).json({
        error: message,
        retryAfter: Math.ceil(windowMs / 1000),
      });
    },
  });

// ─── Global Limiter — applied to all routes ──────────────────────
export const rateLimiter = buildLimiter({
  windowMs: env.RATE_LIMIT_WINDOW_MS,  // 15 mins
  max: env.RATE_LIMIT_MAX,             // 100 requests
  message: "Too many requests, please try again later",
});

// ─── Auth Limiter — strict, for login/signup ─────────────────────
export const authLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,  // 15 mins
  max: 10,                    // only 10 attempts
  message: "Too many auth attempts, please try again after 15 minutes",
});

// ─── Job Creation Limiter — prevent queue flooding ───────────────
export const jobCreationLimiter = buildLimiter({
  windowMs: 60 * 1000,  // 1 min
  max: 20,              // 20 jobs per minute
  message: "Job creation limit reached, please slow down",
});

// ─── API Limiter — for general API endpoints ─────────────────────
export const apiLimiter = buildLimiter({
  windowMs: 60 * 1000,  // 1 min
  max: 60,              // 60 requests per minute
  message: "API rate limit exceeded, please try again shortly",
});