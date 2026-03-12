
import { Worker } from "bullmq";
import { query } from "../../config/db.js";
import fs from "fs/promises";
import path from "path";
import { createObjectCsvWriter } from "csv-writer";
import PDFDocument from "pdfkit";

// ─── Output Directory ────────────────────────────────────────────
const OUTPUT_DIR = path.resolve("uploads/reports");
await fs.mkdir(OUTPUT_DIR, { recursive: true });

// ─── Report Generators ───────────────────────────────────────────

// 1. Job Summary Report — all jobs for a user in a date range
const generateJobSummary = async (job, { user_id, from, to, format }) => {
  await job.updateProgress(10);

  const { rows } = await query(
    `SELECT
       id, name, type, status, priority,
       attempts, max_attempts, progress,
       created_at, started_at, completed_at
     FROM jobs
     WHERE user_id = $1
       AND created_at BETWEEN $2 AND $3
     ORDER BY created_at DESC`,
    [user_id, from || "2000-01-01", to || new Date().toISOString()]
  );

  await job.updateProgress(40);

  const filename  = `job_summary_${user_id}_${Date.now()}`;
  const outputPath = path.join(OUTPUT_DIR, `${filename}.${format}`);

  if (format === "csv") {
    const csvWriter = createObjectCsvWriter({
      path:   outputPath,
      header: [
        { id: "id",           title: "Job ID"        },
        { id: "name",         title: "Name"          },
        { id: "type",         title: "Type"          },
        { id: "status",       title: "Status"        },
        { id: "priority",     title: "Priority"      },
        { id: "attempts",     title: "Attempts"      },
        { id: "max_attempts", title: "Max Attempts"  },
        { id: "progress",     title: "Progress (%)"  },
        { id: "created_at",   title: "Created At"    },
        { id: "started_at",   title: "Started At"    },
        { id: "completed_at", title: "Completed At"  },
      ],
    });
    await csvWriter.writeRecords(rows);

  } else if (format === "pdf") {
    await generatePDF(outputPath, {
      title:    "Job Summary Report",
      subtitle: `From: ${from || "All time"} → To: ${to || "Now"}`,
      headers:  ["Name", "Type", "Status", "Attempts", "Progress", "Created At"],
      rows:     rows.map((r) => [
        r.name, r.type, r.status,
        `${r.attempts}/${r.max_attempts}`,
        `${r.progress}%`,
        new Date(r.created_at).toLocaleString(),
      ]),
    });
  }

  await job.updateProgress(90);
  return { outputPath, filename: `${filename}.${format}`, totalRows: rows.length };
};

// 2. Job Stats Report — aggregated counts by type and status
const generateJobStats = async (job, { user_id, format }) => {
  await job.updateProgress(10);

  const { rows } = await query(
    `SELECT
       type,
       COUNT(*)                                         AS total,
       COUNT(*) FILTER (WHERE status = 'completed')     AS completed,
       COUNT(*) FILTER (WHERE status = 'failed')        AS failed,
       COUNT(*) FILTER (WHERE status = 'dead')          AS dead,
       ROUND(AVG(progress))                             AS avg_progress,
       ROUND(AVG(EXTRACT(EPOCH FROM (completed_at - started_at)))) AS avg_duration_secs
     FROM jobs
     WHERE user_id = $1
     GROUP BY type`,
    [user_id]
  );

  await job.updateProgress(40);

  const filename   = `job_stats_${user_id}_${Date.now()}`;
  const outputPath = path.join(OUTPUT_DIR, `${filename}.${format}`);

  if (format === "csv") {
    const csvWriter = createObjectCsvWriter({
      path:   outputPath,
      header: [
        { id: "type",              title: "Job Type"          },
        { id: "total",             title: "Total"             },
        { id: "completed",         title: "Completed"         },
        { id: "failed",            title: "Failed"            },
        { id: "dead",              title: "Dead"              },
        { id: "avg_progress",      title: "Avg Progress (%)"  },
        { id: "avg_duration_secs", title: "Avg Duration (s)"  },
      ],
    });
    await csvWriter.writeRecords(rows);

  } else if (format === "pdf") {
    await generatePDF(outputPath, {
      title:   "Job Statistics Report",
      headers: ["Type", "Total", "Completed", "Failed", "Dead", "Avg Duration (s)"],
      rows:    rows.map((r) => [
        r.type, r.total, r.completed,
        r.failed, r.dead, r.avg_duration_secs,
      ]),
    });
  }

  await job.updateProgress(90);
  return { outputPath, filename: `${filename}.${format}`, totalRows: rows.length };
};

// ─── PDF Generator Helper ────────────────────────────────────────
const generatePDF = (outputPath, { title, subtitle, headers, rows }) => {
  return new Promise((resolve, reject) => {
    const doc  = new PDFDocument({ margin: 40, size: "A4" });
    const stream = require("fs").createWriteStream(outputPath);

    doc.pipe(stream);

    // Title
    doc.fontSize(20).font("Helvetica-Bold").text(title, { align: "center" });
    doc.moveDown(0.5);

    // Subtitle
    if (subtitle) {
      doc.fontSize(10).font("Helvetica").fillColor("#666").text(subtitle, { align: "center" });
      doc.fillColor("#000").moveDown(1);
    }

    // Generated at
    doc.fontSize(9).fillColor("#999")
       .text(`Generated: ${new Date().toLocaleString()}`, { align: "right" });
    doc.fillColor("#000").moveDown(1);

    // Table headers
    const colWidth = (doc.page.width - 80) / headers.length;
    let x = 40;
    let y = doc.y;

    doc.fontSize(10).font("Helvetica-Bold");
    headers.forEach((header) => {
      doc.text(header, x, y, { width: colWidth, ellipsis: true });
      x += colWidth;
    });

    doc.moveDown(0.5);
    doc.moveTo(40, doc.y).lineTo(doc.page.width - 40, doc.y).stroke();
    doc.moveDown(0.5);

    // Table rows
    doc.fontSize(9).font("Helvetica");
    rows.forEach((row, i) => {
      // Alternate row background
      if (i % 2 === 0) {
        doc.rect(40, doc.y - 2, doc.page.width - 80, 16).fill("#f9f9f9").fillColor("#000");
      }

      x = 40;
      y = doc.y;
      row.forEach((cell) => {
        doc.text(String(cell ?? "—"), x, y, { width: colWidth, ellipsis: true });
        x += colWidth;
      });
      doc.moveDown(0.5);

      // Add new page if running out of space
      if (doc.y > doc.page.height - 80) doc.addPage();
    });

    doc.end();
    stream.on("finish", resolve);
    stream.on("error",  reject);
  });
};

// ─── Report Type Map ─────────────────────────────────────────────
const reportMap = {
  job_summary: generateJobSummary,
  job_stats:   generateJobStats,
};

// ─── Connection ──────────────────────────────────────────────────
const connection = {
  host:     process.env.REDIS_HOST     || "localhost",
  port:     process.env.REDIS_PORT     || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
};

// ─── Report Worker ───────────────────────────────────────────────
export const reportWorker = new Worker(
  "report",
  async (job) => {
    const {
      report_type,       // "job_summary" | "job_stats"
      format = "csv",    // "csv" | "pdf"
      user_id,
      from,
      to,
    } = job.data;

    if (!report_type) throw new Error("report_type is required");
    if (!user_id)     throw new Error("user_id is required");

    const supported = ["csv", "pdf"];
    if (!supported.includes(format)) {
      throw new Error(`Unsupported format: ${format}. Supported: ${supported.join(", ")}`);
    }

    const reportFn = reportMap[report_type];
    if (!reportFn) {
      throw new Error(`Unknown report_type: ${report_type}. Available: ${Object.keys(reportMap).join(", ")}`);
    }

    const result = await reportFn(job, { user_id, from, to, format });

    await job.updateProgress(100);

    console.log(`✅ Report generated — ${report_type} → ${result.filename}`);

    return {
      ...result,
      report_type,
      format,
      generatedAt: new Date().toISOString(),
    };
  },
  {
    connection,
    concurrency: 2,   // reports are DB + I/O heavy — keep low
  }
);

// ─── Worker Event Hooks ──────────────────────────────────────────
reportWorker.on("completed", (job) => {
  console.log(`📊 Report job [${job.id}] completed`);
});

reportWorker.on("failed", (job, err) => {
  console.error(`📊 Report job [${job.id}] failed — attempt ${job.attemptsMade}: ${err.message}`);
});

reportWorker.on("error", (err) => {
  console.error("📊 Report worker error:", err.message);
});

// ─── Graceful Shutdown ───────────────────────────────────────────
process.on("SIGINT", async () => {
  await reportWorker.close();
  console.log("🔌 Report worker closed");
  process.exit(0);
});

console.log("✅ Report worker started");