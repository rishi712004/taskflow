
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { createServer } from "http";
import { Server } from "socket.io";
import { connectRedis } from "./config/redis.js";
import { env } from "./config/env.js";
import "./queues/workers/emailWorker.js";
import "./queues/workers/imageWorker.js";
import "./queues/workers/reportWorker.js";
// Routes
import jobRoutes from "./routes/jobs.routes.js";
import authRoutes from "./routes/auth.routes.js";
import metricsRoutes from "./routes/metrics.routes.js";

// Sockets
import { registerJobEvents } from "./sockets/jobEvents.js";

// Middlewares
import { rateLimiter } from "./middlewares/rateLimit.middleware.js";

const app = express();
const httpServer = createServer(app);

// ─── Socket.io Setup ────────────────────────────────────────────
export const io = new Server(httpServer, {
  cors: {
    origin: env.CLIENT_URL,
    methods: ["GET", "POST"],
  },
});

registerJobEvents(io);

// ─── Global Middlewares ─────────────────────────────────────────
app.use(helmet());                          // Security headers
app.use(cors({ origin: env.CLIENT_URL }));  // CORS
app.use(morgan("dev"));                     // Request logging
app.use(express.json());                    // Parse JSON bodies
app.use(express.urlencoded({ extended: true }));
app.use(rateLimiter);                       // Global rate limiting

// ─── Routes ─────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/metrics", metricsRoutes);

// ─── Health Check ────────────────────────────────────────────────
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    environment: env.NODE_ENV,
  });
});

// ─── 404 Handler ─────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.originalUrl} not found` });
});

// ─── Global Error Handler ────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error("💥 Unhandled Error:", err.message);
  res.status(err.status || 500).json({
    error: env.NODE_ENV === "production" ? "Internal server error" : err.message,
    ...(env.NODE_ENV !== "production" && { stack: err.stack }),
  });
});

// ─── Start Server ────────────────────────────────────────────────
const start = async () => {
  await connectRedis();

  httpServer.listen(env.PORT, () => {
    console.log(`🚀 Server running on http://localhost:${env.PORT}`);
    console.log(`🌍 Environment: ${env.NODE_ENV}`);
    console.log(`🔌 WebSocket ready`);
  });
};

start();

export default app;