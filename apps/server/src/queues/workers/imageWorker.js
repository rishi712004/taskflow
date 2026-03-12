
import { Worker } from "bullmq";
import sharp from "sharp";
import path from "path";
import fs from "fs/promises";

// ─── Output Directory ────────────────────────────────────────────
const OUTPUT_DIR = path.resolve("uploads/processed");

// Ensure output directory exists on startup
await fs.mkdir(OUTPUT_DIR, { recursive: true });

// ─── Supported Operations ────────────────────────────────────────
const operations = {

  // Resize image to given width/height
  resize: async (image, { width, height, fit = "cover" }) => {
    if (!width && !height) throw new Error("width or height required for resize");
    return image.resize({ width, height, fit });
  },

  // Convert to different format
  convert: async (image, { format }) => {
    const supported = ["jpeg", "png", "webp", "avif", "gif"];
    if (!supported.includes(format)) {
      throw new Error(`Unsupported format: ${format}. Supported: ${supported.join(", ")}`);
    }
    return image.toFormat(format);
  },

  // Compress image — reduce quality
  compress: async (image, { quality = 80 }) => {
    return image.jpeg({ quality: Math.min(Math.max(quality, 1), 100) });
  },

  // Convert to grayscale
  grayscale: async (image) => {
    return image.grayscale();
  },

  // Crop to exact dimensions
  crop: async (image, { left, top, width, height }) => {
    if (!left || !top || !width || !height) {
      throw new Error("left, top, width and height required for crop");
    }
    return image.extract({ left, top, width, height });
  },

  // Add blur effect
  blur: async (image, { sigma = 3 }) => {
    return image.blur(sigma);
  },

  // Rotate image
  rotate: async (image, { angle = 90 }) => {
    return image.rotate(angle);
  },

  // Generate thumbnail
  thumbnail: async (image, { size = 200 }) => {
    return image.resize(size, size, { fit: "cover" }).jpeg({ quality: 70 });
  },
};

// ─── Connection ──────────────────────────────────────────────────
const connection = {
  host:     process.env.REDIS_HOST     || "localhost",
  port:     process.env.REDIS_PORT     || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
};

// ─── Image Worker ────────────────────────────────────────────────
export const imageWorker = new Worker(
  "image",
  async (job) => {
    const {
      inputPath,    // absolute path or URL to source image
      operation,    // one of the operations above
      options = {}, // operation-specific options
      outputName,   // optional custom output filename
    } = job.data;

    // Validate required fields
    if (!inputPath)  throw new Error("inputPath is required");
    if (!operation)  throw new Error("operation is required");

    const operationFn = operations[operation];
    if (!operationFn) {
      throw new Error(`Unknown operation: ${operation}. Available: ${Object.keys(operations).join(", ")}`);
    }

    // Report progress — 10%
    await job.updateProgress(10);

    // Load image with sharp
    let image = sharp(inputPath);

    // Get metadata before processing
    const metadata = await image.metadata();
    await job.updateProgress(30);

    // Apply operation
    image = await operationFn(image, options);
    await job.updateProgress(60);

    // Build output path
    const ext        = operation === "convert" ? options.format : metadata.format;
    const filename   = outputName || `${path.basename(inputPath, path.extname(inputPath))}_${operation}_${Date.now()}.${ext}`;
    const outputPath = path.join(OUTPUT_DIR, filename);

    // Write processed image to disk
    await image.toFile(outputPath);
    await job.updateProgress(90);

    // Get output file size
    const { size } = await fs.stat(outputPath);
    await job.updateProgress(100);

    console.log(`✅ Image processed — ${operation} → ${filename}`);

    return {
      inputPath,
      outputPath,
      filename,
      operation,
      format:          ext,
      originalSize:    metadata.size,
      processedSize:   size,
      width:           metadata.width,
      height:          metadata.height,
      processedAt:     new Date().toISOString(),
    };
  },
  {
    connection,
    concurrency: 3,       // image processing is CPU heavy — keep low
    limiter: {
      max:      5,        // max 5 images
      duration: 1000,     // per second
    },
  }
);

// ─── Worker Event Hooks ──────────────────────────────────────────
imageWorker.on("completed", (job) => {
  console.log(`🖼️  Image job [${job.id}] completed`);
});

imageWorker.on("failed", (job, err) => {
  console.error(`🖼️  Image job [${job.id}] failed — attempt ${job.attemptsMade}: ${err.message}`);
});

imageWorker.on("error", (err) => {
  console.error("🖼️  Image worker error:", err.message);
});

// ─── Graceful Shutdown ───────────────────────────────────────────
process.on("SIGINT", async () => {
  await imageWorker.close();
  console.log("🔌 Image worker closed");
  process.exit(0);
});

console.log("✅ Image worker started");