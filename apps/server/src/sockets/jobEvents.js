import { getJobStats } from "../models/job.model.js";
import { getDLQStats } from "../queues/deadLetterQueue.js";

// ─── Connected Users Map ─────────────────────────────────────────
// userId → Set of socket IDs (one user can have multiple tabs open)
const connectedUsers = new Map();

// ─── Register Job Events ─────────────────────────────────────────
export const registerJobEvents = (io) => {

  io.on("connection", (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // ─── Authenticate Socket ───────────────────────────────────
    // Client must emit "authenticate" with their JWT token
    socket.on("authenticate", async ({ userId }) => {
      if (!userId) {
        socket.emit("error", { message: "userId required to authenticate" });
        return;
      }

      // Join a private room for this user
      socket.join(`user:${userId}`);

      // Track connected sockets per user
      if (!connectedUsers.has(userId)) {
        connectedUsers.set(userId, new Set());
      }
      connectedUsers.get(userId).add(socket.id);

      console.log(`✅ Socket [${socket.id}] authenticated as user [${userId}]`);

      // Send initial stats on connect
      try {
        const [jobStats, dlqStats] = await Promise.all([
          getJobStats(userId),
          getDLQStats(),
        ]);

        socket.emit("stats:initial", { jobStats, dlqStats });
      } catch (err) {
        console.error("Failed to send initial stats:", err.message);
      }

      socket.emit("authenticated", {
        message: "Socket authenticated successfully",
        socketId: socket.id,
      });
    });

    // ─── Subscribe To Specific Job ─────────────────────────────
    // Client emits this to get live updates for a single job
    socket.on("job:subscribe", ({ jobId }) => {
      if (!jobId) return;
      socket.join(`job:${jobId}`);
      console.log(`📡 Socket [${socket.id}] subscribed to job [${jobId}]`);
      socket.emit("job:subscribed", { jobId });
    });

    // ─── Unsubscribe From Job ──────────────────────────────────
    socket.on("job:unsubscribe", ({ jobId }) => {
      if (!jobId) return;
      socket.leave(`job:${jobId}`);
      console.log(`📡 Socket [${socket.id}] unsubscribed from job [${jobId}]`);
    });

    // ─── Request Live Stats Refresh ────────────────────────────
    socket.on("stats:refresh", async ({ userId }) => {
      if (!userId) return;

      try {
        const [jobStats, dlqStats] = await Promise.all([
          getJobStats(userId),
          getDLQStats(),
        ]);

        socket.emit("stats:update", { jobStats, dlqStats });
      } catch (err) {
        console.error("Stats refresh error:", err.message);
        socket.emit("error", { message: "Failed to refresh stats" });
      }
    });

    // ─── Disconnect ────────────────────────────────────────────
    socket.on("disconnect", (reason) => {
      // Remove socket from connectedUsers map
      connectedUsers.forEach((sockets, userId) => {
        if (sockets.has(socket.id)) {
          sockets.delete(socket.id);

          // Clean up empty user entries
          if (sockets.size === 0) {
            connectedUsers.delete(userId);
          }

          console.log(`🔌 Socket [${socket.id}] disconnected — reason: ${reason}`);
        }
      });
    });

    // ─── Ping/Pong Heartbeat ───────────────────────────────────
    socket.on("ping", () => {
      socket.emit("pong", { timestamp: Date.now() });
    });
  });

  // ─── Broadcast Helpers (called from jobQueue.js) ─────────────

  // Emit job update to all sockets subscribed to that job
  io.emitJobUpdate = (queueJobId, data) => {
    io.to(`job:${queueJobId}`).emit("job:update", {
      queueJobId,
      ...data,
      timestamp: new Date().toISOString(),
    });
  };

  // Emit stats update to a specific user's room
  io.emitStatsUpdate = async (userId) => {
    try {
      const [jobStats, dlqStats] = await Promise.all([
        getJobStats(userId),
        getDLQStats(),
      ]);

      io.to(`user:${userId}`).emit("stats:update", {
        jobStats,
        dlqStats,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      console.error("emitStatsUpdate error:", err.message);
    }
  };

  // Broadcast DLQ alert to all connected clients
  io.emitDLQAlert = (data) => {
    io.emit("dlq:alert", {
      ...data,
      timestamp: new Date().toISOString(),
    });
  };

  console.log("✅ Socket.io job events registered");
};

// ─── Get Connected Users Count ───────────────────────────────────
export const getConnectedUsersCount = () => connectedUsers.size;

// ─── Get Connected Sockets Count ────────────────────────────────
export const getConnectedSocketsCount = () => {
  let total = 0;
  connectedUsers.forEach((sockets) => (total += sockets.size));
  return total;
};