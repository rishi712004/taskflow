import { Queue, Worker, QueueEvents } from "bullmq";
import { updateJobStatus, getJobStats } from "../models/job.model.js";
import { io } from "../app.js";

// ─── Connection ──────────────────────────────────────────────────
const connection = {
  host:     process.env.REDIS_HOST     || "localhost",
  port:     process.env.REDIS_PORT     || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
};

// ─── Dead Letter Queue ───────────────────────────────────────────
// Jobs land here after exhausting all retry attempts
export const deadLetterQueue = new Queue("dead-letter", {
  connection,
  defaultJobOptions: {
    removeOnComplete: false, // keep ALL completed DLQ jobs for audit
    removeOnFail:     false, // keep ALL failed DLQ jobs for audit
  },
});

// ─── Move Job To DLQ ─────────────────────────────────────────────
export const moveToDeadLetter = async ({
  jobId,
  queueJobId,
  type,
  payload,
  error,
  attempts,
}) => {
  // 1. Add to dead letter queue for audit trail
  await deadLetterQueue.add(
    "dead",
    {
      originalJobId:    jobId,
      originalType:     type,
      payload,
      error,
      attempts,
      diedAt:           new Date().toISOString(),
    },
    {
      jobId: `dlq:${jobId}`, // predictable ID tied to original job
    }
  );

  // 2. Update status in PostgreSQL
  const updatedJob = await updateJobStatus(queueJobId, {
    status:  "dead",
    error:   `Exhausted all ${attempts} attempts. Last error: ${error}`,
  });

  // 3. Notify frontend via WebSocket
  io.emit(`job:${queueJobId}:update`, {
    status: "dead",
    error,
  });

  // 4. Emit to a global dead letter channel — dashboard can show alerts
  io.emit("dlq:job:added", {
    jobId,
    type,
    error,
    attempts,
    diedAt: new Date().toISOString(),
  });

  console.warn(`💀 Job [${jobId}] moved to dead letter queue after ${attempts} attempts`);

  return updatedJob;
};

// ─── DLQ Worker — processes dead jobs for alerting/logging ───────
export const deadLetterWorker = new Worker(
  "dead-letter",
  async (job) => {
    const {
      originalJobId,
      originalType,
      payload,
      error,
      attempts,
      diedAt,
    } = job.data;

    // Log dead job details
    console.error(`
      💀 DEAD LETTER JOB
      ─────────────────────────────
      Original Job ID : ${originalJobId}
      Type            : ${originalType}
      Attempts        : ${attempts}
      Error           : ${error}
      Died At         : ${diedAt}
      Payload         : ${JSON.stringify(payload, null, 2)}
      ─────────────────────────────
    `);

    // Here you could also:
    // - Send alert email to admin
    // - Post to Slack webhook
    // - Write to an audit log table
    // - Trigger PagerDuty alert

    return {
      logged:        true,
      originalJobId,
      processedAt:   new Date().toISOString(),
    };
  },
  {
    connection,
    concurrency: 1, // process dead jobs one at a time — not time sensitive
  }
);

// ─── Listen For Failed Jobs Across All Queues ────────────────────
const watchQueue = (queueName) => {
  const events = new QueueEvents(queueName, { connection });

  events.on("failed", async ({ jobId, failedReason, attemptsMade }) => {
    try {
      // Fetch the job to check if it has exhausted retries
      const { Queue: BullQueue } = await import("bullmq");
      const q    = new BullQueue(queueName, { connection });
      const bullJob = await q.getJob(jobId);

      if (!bullJob) return;

      const maxAttempts = bullJob.opts?.attempts || 3;

      // Only move to DLQ if all retries exhausted
      if (attemptsMade >= maxAttempts) {
        await moveToDeadLetter({
          jobId:      bullJob.data?.jobId,
          queueJobId: jobId,
          type:       queueName,
          payload:    bullJob.data,
          error:      failedReason,
          attempts:   attemptsMade,
        });
      }
    } catch (err) {
      console.error(`DLQ watcher error for [${queueName}]:`, err.message);
    }
  });
};

// Watch all queues for exhausted jobs
["email", "image", "report"].forEach(watchQueue);

// ─── DLQ Stats ───────────────────────────────────────────────────
export const getDLQStats = async () => {
  const [waiting, failed, completed] = await Promise.all([
    deadLetterQueue.getWaitingCount(),
    deadLetterQueue.getFailedCount(),
    deadLetterQueue.getCompletedCount(),
  ]);

  return {
    waiting,
    failed,
    completed,
    total: waiting + failed + completed,
  };
};

// ─── Retry All Dead Jobs ─────────────────────────────────────────
export const retryAllDeadJobs = async () => {
  const deadJobs = await deadLetterQueue.getFailed();

  const results = await Promise.allSettled(
    deadJobs.map((job) => job.retry())
  );

  const succeeded = results.filter((r) => r.status === "fulfilled").length;
  const failed    = results.filter((r) => r.status === "rejected").length;

  console.log(`♻️  DLQ retry: ${succeeded} succeeded, ${failed} failed`);
  return { succeeded, failed, total: deadJobs.length };
};

// ─── Worker Event Hooks ──────────────────────────────────────────
deadLetterWorker.on("completed", (job) => {
  console.log(`💀 DLQ job [${job.id}] processed`);
});

deadLetterWorker.on("error", (err) => {
  console.error("💀 DLQ worker error:", err.message);
});

// ─── Graceful Shutdown ───────────────────────────────────────────
process.on("SIGINT", async () => {
  await deadLetterQueue.close();
  await deadLetterWorker.close();
  console.log("🔌 Dead letter queue closed");
  process.exit(0);
});

console.log("✅ Dead letter queue initialized");