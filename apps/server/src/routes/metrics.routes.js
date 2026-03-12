// apps/server/src/routes/metrics.routes.js
import { Router } from "express";
import { authenticate, requireAdmin } from "../middlewares/auth.middleware.js";
import { apiLimiter }                 from "../middlewares/rateLimit.middleware.js";
import { getJobStats }                from "../models/job.model.js";
import { getDLQStats }                from "../queues/deadLetterQueue.js";
import { emailQueue, imageQueue, reportQueue } from "../queues/jobQueue.js";
import { getConnectedUsersCount, getConnectedSocketsCount } from "../sockets/jobEvents.js";
import { query }                      from "../config/db.js";
import { redisClient }                from "../config/redis.js";

const router = Router();

// ─── User Metrics — own stats only ──────────────────────────────
// GET /api/metrics/me
router.get("/me", authenticate, apiLimiter, async (req, res) => {
  try {
    const [jobStats, queueDepths] = await Promise.all([
      getJobStats(req.user.id),

      // How deep are the queues right now?
      Promise.all([
        emailQueue.getWaitingCount(),
        imageQueue.getWaitingCount(),
        reportQueue.getWaitingCount(),
      ]),
    ]);

    const [emailDepth, imageDepth, reportDepth] = queueDepths;

    res.status(200).json({
      jobStats,
      queueDepths: {
        email:  emailDepth,
        image:  imageDepth,
        report: reportDepth,
      },
    });
  } catch (err) {
    console.error("User metrics error:", err.message);
    res.status(500).json({ error: "Failed to fetch metrics" });
  }
});

// ─── Admin Metrics — full system overview ────────────────────────
// GET /api/metrics/system
router.get("/system", authenticate, requireAdmin, async (req, res) => {
  try {
    const [
      dlqStats,
      emailCounts,
      imageCounts,
      reportCounts,
      dbStats,
      redisInfo,
    ] = await Promise.all([

      // DLQ stats
      getDLQStats(),

      // BullMQ queue counts per queue
      Promise.all([
        emailQueue.getWaitingCount(),
        emailQueue.getActiveCount(),
        emailQueue.getCompletedCount(),
        emailQueue.getFailedCount(),
        emailQueue.getDelayedCount(),
      ]),
      Promise.all([
        imageQueue.getWaitingCount(),
        imageQueue.getActiveCount(),
        imageQueue.getCompletedCount(),
        imageQueue.getFailedCount(),
        imageQueue.getDelayedCount(),
      ]),
      Promise.all([
        reportQueue.getWaitingCount(),
        reportQueue.getActiveCount(),
        reportQueue.getCompletedCount(),
        reportQueue.getFailedCount(),
        reportQueue.getDelayedCount(),
      ]),

      // PostgreSQL — total jobs across all users
      query(`
        SELECT
          COUNT(*)                                          AS total_jobs,
          COUNT(*) FILTER (WHERE status = 'waiting')        AS waiting,
          COUNT(*) FILTER (WHERE status = 'active')         AS active,
          COUNT(*) FILTER (WHERE status = 'completed')      AS completed,
          COUNT(*) FILTER (WHERE status = 'failed')         AS failed,
          COUNT(*) FILTER (WHERE status = 'dead')           AS dead,
          COUNT(DISTINCT user_id)                           AS total_users
        FROM jobs
      `),

      // Redis memory usage
      redisClient.info("memory"),
    ]);

    // Parse Redis memory info
    const redisMemoryMatch = redisInfo.match(/used_memory_human:(\S+)/);
    const redisMemory      = redisMemoryMatch ? redisMemoryMatch[1] : "unknown";

    const formatQueue = ([waiting, active, completed, failed, delayed]) => ({
      waiting, active, completed, failed, delayed,
    });

    res.status(200).json({
      system: {
        uptime:           process.uptime(),
        nodeVersion:      process.version,
        memoryUsage:      process.memoryUsage(),
        connectedUsers:   getConnectedUsersCount(),
        connectedSockets: getConnectedSocketsCount(),
        redisMemory,
      },
      database: dbStats.rows[0],
      queues: {
        email:       formatQueue(emailCounts),
        image:       formatQueue(imageCounts),
        report:      formatQueue(reportCounts),
        deadLetter:  dlqStats,
      },
    });
  } catch (err) {
    console.error("System metrics error:", err.message);
    res.status(500).json({ error: "Failed to fetch system metrics" });
  }
});

// ─── Prometheus Metrics — for monitoring tools ───────────────────
// GET /api/metrics/prometheus
router.get("/prometheus", authenticate, requireAdmin, async (req, res) => {
  try {
    const [
      emailWaiting,
      imageWaiting,
      reportWaiting,
      emailActive,
      imageActive,
      reportActive,
      dlqStats,
      dbStats,
    ] = await Promise.all([
      emailQueue.getWaitingCount(),
      imageQueue.getWaitingCount(),
      reportQueue.getWaitingCount(),
      emailQueue.getActiveCount(),
      imageQueue.getActiveCount(),
      reportQueue.getActiveCount(),
      getDLQStats(),
      query(`
        SELECT
          COUNT(*) FILTER (WHERE status = 'completed') AS completed,
          COUNT(*) FILTER (WHERE status = 'failed')    AS failed,
          COUNT(*) FILTER (WHERE status = 'dead')      AS dead
        FROM jobs
      `),
    ]);

    const { completed, failed, dead } = dbStats.rows[0];

    // Prometheus text format
    const metrics = `
# HELP taskflow_queue_waiting Number of waiting jobs per queue
# TYPE taskflow_queue_waiting gauge
taskflow_queue_waiting{queue="email"}  ${emailWaiting}
taskflow_queue_waiting{queue="image"}  ${imageWaiting}
taskflow_queue_waiting{queue="report"} ${reportWaiting}

# HELP taskflow_queue_active Number of active jobs per queue
# TYPE taskflow_queue_active gauge
taskflow_queue_active{queue="email"}  ${emailActive}
taskflow_queue_active{queue="image"}  ${imageActive}
taskflow_queue_active{queue="report"} ${reportActive}

# HELP taskflow_jobs_total Total jobs by final status
# TYPE taskflow_jobs_total counter
taskflow_jobs_total{status="completed"} ${completed}
taskflow_jobs_total{status="failed"}    ${failed}
taskflow_jobs_total{status="dead"}      ${dead}

# HELP taskflow_dlq_total Total jobs in dead letter queue
# TYPE taskflow_dlq_total gauge
taskflow_dlq_total ${dlqStats.total}

# HELP taskflow_connected_sockets Current WebSocket connections
# TYPE taskflow_connected_sockets gauge
taskflow_connected_sockets ${getConnectedSocketsCount()}

# HELP taskflow_process_memory_bytes Node.js heap memory usage
# TYPE taskflow_process_memory_bytes gauge
taskflow_process_memory_bytes ${process.memoryUsage().heapUsed}

# HELP taskflow_uptime_seconds Process uptime in seconds
# TYPE taskflow_uptime_seconds counter
taskflow_uptime_seconds ${Math.floor(process.uptime())}
    `.trim();

    res.setHeader("Content-Type", "text/plain; version=0.0.4");
    res.status(200).send(metrics);
  } catch (err) {
    console.error("Prometheus metrics error:", err.message);
    res.status(500).json({ error: "Failed to generate metrics" });
  }
});

export default router;