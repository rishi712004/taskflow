import { createClient } from "redis";
import { env } from "./env.js";

// Main client — for general get/set operations
const redisClient = createClient({
  socket: {
    host: env.REDIS_HOST,
    port: env.REDIS_PORT,
    tls: {}, // ✅ ADD THIS (VERY IMPORTANT)
    reconnectStrategy: (retries) => {
      if (retries > 10) {
  console.error("❌ Redis max reconnection attempts reached");
  return new Error("Retry attempts exhausted"); 
}
      return Math.min(retries * 100, 3000);
    },
  },
  password: env.REDIS_PASSWORD || undefined,
});

// Subscriber client — separate connection needed for pub/sub
const redisSubscriber = redisClient.duplicate();

// Publisher client — separate connection for publishing events
const redisPublisher = redisClient.duplicate();

const connectRedis = async () => {
  try {
    await redisClient.connect();
    await redisSubscriber.connect();
    await redisPublisher.connect();
    console.log("✅ Redis connected successfully");
  } catch (err) {
  console.error("❌ Redis connection failed:", err.message);
  console.log("⚠️ Continuing without Redis...");
 }
};

// Graceful shutdown
process.on("SIGINT", async () => {
  await redisClient.quit();
  await redisSubscriber.quit();
  await redisPublisher.quit();
  console.log("🔌 Redis connections closed");
  process.exit(0);
});

redisClient.on("error", (err) => console.error("Redis Client Error:", err));
redisSubscriber.on("error", (err) => console.error("Redis Subscriber Error:", err));
redisPublisher.on("error", (err) => console.error("Redis Publisher Error:", err));

export { redisClient, redisSubscriber, redisPublisher, connectRedis };
