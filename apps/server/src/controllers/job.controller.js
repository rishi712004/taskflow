// apps/server/src/controllers/job.controller.js
import {
  createJob as createJobModel,
  getJobsByUser,
  getJobById as getJobByIdModel,
  deleteJob as deleteJobModel,
  getJobStats as getJobStatsModel,
  linkQueueJobId,
} from "../models/job.model.js";
import { addJobToQueue, retryJobInQueue } from "../queues/jobQueue.js";

// ─── Valid Job Types ─────────────────────────────────────────────
const VALID_TYPES = ["email", "image", "report"];

// ─── Create Job ──────────────────────────────────────────────────
export const createJob = async (req, res) => {
  try {
    const {
      name,
      type,
      payload = {},
      priority = 0,
      max_attempts = 3,
      scheduled_at = null,
    } = req.body;

    // Validate input
    if (!name || !type) {
      return res.status(400).json({ error: "Name and type are required" });
    }

    if (!VALID_TYPES.includes(type)) {
      return res.status(400).json({
        error: `Invalid type. Must be one of: ${VALID_TYPES.join(", ")}`,
      });
    }

    if (priority < 0 || priority > 10) {
      return res.status(400).json({ error: "Priority must be between 0 and 10" });
    }

    if (max_attempts < 1 || max_attempts > 10) {
      return res.status(400).json({ error: "Max attempts must be between 1 and 10" });
    }

    // 1. Save job to PostgreSQL first
    const job = await createJobModel({
      user_id: req.user.id,
      name,
      type,
      payload,
      priority,
      max_attempts,
      scheduled_at,
    });

    // 2. Push to BullMQ queue
    const queueJob = await addJobToQueue({
      jobId:       job.id,
      type,
      payload,
      priority,
      max_attempts,
      scheduled_at,
    });

    // 3. Link BullMQ job ID back to DB record
    const linkedJob = await linkQueueJobId(job.id, queueJob.id);

    res.status(201).json({
      message: "Job created and queued successfully",
      job: linkedJob,
    });
  } catch (err) {
    console.error("Create job error:", err.message);
    res.status(500).json({ error: "Failed to create job" });
  }
};

// ─── Get All Jobs ────────────────────────────────────────────────
export const getJobs = async (req, res) => {
  try {
    const {
      status,
      type,
      limit = 20,
      offset = 0,
    } = req.query;

    // Validate query params
    if (status && !["waiting", "active", "completed", "failed", "dead"].includes(status)) {
      return res.status(400).json({ error: "Invalid status filter" });
    }

    if (type && !VALID_TYPES.includes(type)) {
      return res.status(400).json({ error: "Invalid type filter" });
    }

    const jobs = await getJobsByUser(req.user.id, {
      status,
      type,
      limit:  Math.min(parseInt(limit), 100), // cap at 100
      offset: parseInt(offset),
    });

    res.status(200).json({ jobs });
  } catch (err) {
    console.error("Get jobs error:", err.message);
    res.status(500).json({ error: "Failed to fetch jobs" });
  }
};

// ─── Get Job By ID ───────────────────────────────────────────────
export const getJobById = async (req, res) => {
  try {
    const job = await getJobByIdModel(req.params.id, req.user.id);

    if (!job) {
      return res.status(404).json({ error: "Job not found" });
    }

    res.status(200).json({ job });
  } catch (err) {
    console.error("Get job error:", err.message);
    res.status(500).json({ error: "Failed to fetch job" });
  }
};

// ─── Retry Job ───────────────────────────────────────────────────
export const retryJob = async (req, res) => {
  try {
    const job = await getJobByIdModel(req.params.id, req.user.id);

    if (!job) {
      return res.status(404).json({ error: "Job not found" });
    }

    // Only failed or dead jobs can be retried
    if (!["failed", "dead"].includes(job.status)) {
      return res.status(400).json({
        error: `Only failed or dead jobs can be retried. Current status: ${job.status}`,
      });
    }

    const updatedJob = await retryJobInQueue({
      jobId:        job.id,
      queueJobId:   job.queue_job_id,
      type:         job.type,
      payload:      job.payload,
      priority:     job.priority,
      max_attempts: job.max_attempts,
    });

    res.status(200).json({
      message: "Job queued for retry",
      job: updatedJob,
    });
  } catch (err) {
    console.error("Retry job error:", err.message);
    res.status(500).json({ error: "Failed to retry job" });
  }
};

// ─── Delete Job ──────────────────────────────────────────────────
export const deleteJob = async (req, res) => {
  try {
    const job = await getJobByIdModel(req.params.id, req.user.id);

    if (!job) {
      return res.status(404).json({ error: "Job not found" });
    }

    // Prevent deleting active jobs
    if (job.status === "active") {
      return res.status(400).json({ error: "Cannot delete an active job" });
    }

    await deleteJobModel(req.params.id, req.user.id);

    res.status(200).json({ message: "Job deleted successfully" });
  } catch (err) {
    console.error("Delete job error:", err.message);
    res.status(500).json({ error: "Failed to delete job" });
  }
};

// ─── Get Job Stats ───────────────────────────────────────────────
export const getJobStats = async (req, res) => {
  try {
    const stats = await getJobStatsModel(req.user.id);

    res.status(200).json({ stats });
  } catch (err) {
    console.error("Get stats error:", err.message);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
};