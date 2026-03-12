import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { findUserById } from "../models/user.model.js";

// ─── Verify JWT Token ────────────────────────────────────────────
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "No token provided" });
    }

    const token = authHeader.split(" ")[1];

    let decoded;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return res.status(401).json({ error: "Token expired" });
      }
      return res.status(401).json({ error: "Invalid token" });
    }

    // Attach fresh user from DB — catches deactivated accounts
    const user = await findUserById(decoded.id);
    if (!user) {
      return res.status(401).json({ error: "User no longer exists" });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: "Account deactivated" });
    }

    req.user = user; // available in all downstream handlers
    next();
  } catch (err) {
    console.error("Auth middleware error:", err.message);
    res.status(500).json({ error: "Authentication failed" });
  }
};

// ─── Require Admin Role ──────────────────────────────────────────
export const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
};

// ─── Attach User If Token Exists (optional auth) ─────────────────
export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next(); // no token — continue as guest
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await findUserById(decoded.id);

    if (user && user.is_active) {
      req.user = user;
    }

    next();
  } catch {
    next(); // invalid token — continue as guest silently
  }
};

// ─── Generate Token ──────────────────────────────────────────────
export const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
};