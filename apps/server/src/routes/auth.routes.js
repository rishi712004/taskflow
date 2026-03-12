// apps/server/src/routes/auth.routes.js
import { Router } from "express";
import {
  signup,
  login,
  getMe,
  logout,
} from "../controllers/auth.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { authLimiter } from "../middlewares/rateLimit.middleware.js";

const router = Router();

// ─── Public Routes ───────────────────────────────────────────────
router.post("/signup", authLimiter, signup);
router.post("/login",  authLimiter, login);

// ─── Protected Routes ────────────────────────────────────────────
router.get("/me",      authenticate, getMe);
router.post("/logout", authenticate, logout);

export default router;