// apps/server/src/routes/jobs.routes.js
import { Router } from "express";
import {
  createJob,
  getJobs,
  getJobById,
  retryJob,
  deleteJob,
  getJobStats,
} from "../controllers/job.controller.js";
import { authenticate } from "../middlewares/auth.middleware.js";
import { jobCreationLimiter, apiLimiter } from "../middlewares/rateLimit.middleware.js";

const router = Router();

// All job routes require authentication
router.use(authenticate);

// ─── Job CRUD ────────────────────────────────────────────────────
// POST /api/jobs
router.post("/", jobCreationLimiter, createJob);

// GET /api/jobs
router.get("/", apiLimiter, getJobs);

// GET /api/jobs/stats
router.get("/stats", apiLimiter, getJobStats);

// GET /api/jobs/:id
router.get("/:id", apiLimiter, getJobById);

// POST /api/jobs/:id/retry
router.post("/:id/retry", jobCreationLimiter, retryJob);

// DELETE /api/jobs/:id
router.delete("/:id", deleteJob);

export default router;