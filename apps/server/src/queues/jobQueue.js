
import { Queue, QueueEvents } from "bullmq";
import { redisClient } from "../config/redis.js";
import { updateJobStatus } from "../models/job.model.js";
import { io } from "../app.js";

// ─── Connection Config ───────────────────────────────────────────
const connection = {
  host: process.env.REDIS_HOST || "localhost",
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
};

// ─── Queue Definitions ───────────────────────────────────────────
export const emailQueue  = new Queue("email",  { connection });
export const imageQueue  = new Queue("image",  { connection });
export const reportQueue = new Queue("report", { connection });

const queueMap = {
  email:  emailQueue,
  image:  imageQueue,
  report: reportQueue,
};

// ─── Add Job To Queue ────────────────────────────────────────────
export const addJobToQueue = async ({
  jobId,
  type,
  payload,
  priority    = 0,
  max_attempts = 3,
  scheduled_at = null,
}) => {
  const queue = queueMap[type];

  if (!queue) {
    throw new Error(`Unknown job type: ${type}`);
  }

  const options = {
    jobId: `bullmq-${jobId}`, // predictable ID tied to DB record
    priority,
    attempts: max_attempts,
    backoff: {
      type:  "exponential",
      delay: 1000,               // starts at 1s, doubles each retry
    },
    removeOnComplete: { count: 100 }, // keep last 100 completed jobs in Redis
    removeOnFail:     { count: 200 }, // keep last 200 failed jobs in Redis
  };

  // Delayed job support
  if (scheduled_at) {
    const delay = new Date(scheduled_at).getTime() - Date.now();
    if (delay > 0) options.delay = delay;
  }

  const queueJob = await queue.add(type, { jobId, ...payload }, options);
  return queueJob;
};

// ─── Retry Job In Queue ──────────────────────────────────────────
export const retryJobInQueue = async ({
  jobId,
  queueJobId,
  type,
  payload,
  priority,
  max_attempts,
}) => {
  // Remove old job from queue if it exists
  const queue = queueMap[type];
  try {
    const oldJob = await queue.getJob(queueJobId);
    if (oldJob) await oldJob.remove();
  } catch {
    // Old job may already be gone — that's fine
  }

  // Re-add as fresh job
  const queueJob = await addJobToQueue({
    jobId,
    type,
    payload,
    priority,
    max_attempts,
  });

  // Reset status in DB
  const updatedJob = await updateJobStatus(queueJobId, {
    status:   "waiting",
    error:    null,
    progress: 0,
    attempts: 0,
  });

  return updatedJob;
};

// ─── Queue Events — listen and sync to DB + WebSocket ────────────
const registerQueueEvents = (queue, type) => {
  const events = new QueueEvents(type, { connection });

  events.on("active", async ({ jobId }) => {
    await updateJobStatus(jobId, { status: "active" });
    io.emit(`job:${jobId}:update`, { status: "active" });
  });

  events.on("progress", async ({ jobId, data }) => {
    await updateJobStatus(jobId, { progress: data });
    io.emit(`job:${jobId}:update`, { progress: data });
  });

  events.on("completed", async ({ jobId, returnvalue }) => {
    await updateJobStatus(jobId, {
      status:   "completed",
      result:   returnvalue,
      progress: 100,
    });
    io.emit(`job:${jobId}:update`, { status: "completed", progress: 100 });
  });

  events.on("failed", async ({ jobId, failedReason }) => {
    await updateJobStatus(jobId, {
      status: "failed",
      error:  failedReason,
    });
    io.emit(`job:${jobId}:update`, { status: "failed", error: failedReason });
  });

  events.on("error", (err) => {
    console.error(`❌ Queue [${type}] error:`, err.message);
  });
};

// Register events for all queues
Object.entries(queueMap).forEach(([type, queue]) => {
  registerQueueEvents(queue, type);
});

console.log("✅ Job queues initialized");