// apps/server/src/queues/workers/emailWorker.js
import { Worker } from "bullmq";
import nodemailer from "nodemailer";
import { env } from "../../config/env.js";

// ─── Email Transporter ───────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST     || "smtp.gmail.com",
  port:   process.env.SMTP_PORT     || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Verify SMTP connection on startup
transporter.verify((err) => {
  if (err) console.error("❌ SMTP connection failed:", err.message);
  else     console.log("✅ SMTP connection ready");
});

// ─── Email Templates ─────────────────────────────────────────────
const templates = {
  welcome: ({ name }) => ({
    subject: "Welcome to TaskFlow!",
    html: `
      <h1>Welcome, ${name}!</h1>
      <p>Your account has been created successfully.</p>
      <p>Start creating and managing your background jobs today.</p>
    `,
  }),

  job_completed: ({ jobName, result }) => ({
    subject: `✅ Job "${jobName}" completed`,
    html: `
      <h2>Your job has completed successfully</h2>
      <p><strong>Job:</strong> ${jobName}</p>
      <p><strong>Result:</strong> ${JSON.stringify(result)}</p>
    `,
  }),

  job_failed: ({ jobName, error }) => ({
    subject: `❌ Job "${jobName}" failed`,
    html: `
      <h2>Your job has failed</h2>
      <p><strong>Job:</strong> ${jobName}</p>
      <p><strong>Error:</strong> ${error}</p>
      <p>You can retry this job from your dashboard.</p>
    `,
  }),

  custom: ({ subject, body }) => ({
    subject,
    html: `<div>${body}</div>`,
  }),
};

// ─── Email Worker ────────────────────────────────────────────────
const connection = {
  host:     process.env.REDIS_HOST     || "localhost",
  port:     process.env.REDIS_PORT     || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
};

export const emailWorker = new Worker(
  "email",
  async (job) => {
    const { to, template, data } = job.data;

    // Validate required fields
    if (!to) throw new Error("Recipient email (to) is required");
    if (!template) throw new Error("Email template is required");

    const templateFn = templates[template];
    if (!templateFn) {
      throw new Error(`Unknown template: ${template}. Available: ${Object.keys(templates).join(", ")}`);
    }

    // Report progress — 25%
    await job.updateProgress(25);

    const { subject, html } = templateFn(data || {});

    // Report progress — 50%
    await job.updateProgress(50);

    // Send email
    const info = await transporter.sendMail({
      from:    `"TaskFlow" <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
    });

    // Report progress — 100%
    await job.updateProgress(100);

    console.log(`✅ Email sent to ${to} — MessageId: ${info.messageId}`);

    // Return value stored as job result in DB
    return {
      messageId:  info.messageId,
      recipient:  to,
      template,
      sentAt:     new Date().toISOString(),
    };
  },
  {
    connection,
    concurrency: 5,        // process 5 emails simultaneously
    limiter: {
      max:      10,        // max 10 emails
      duration: 1000,      // per 1 second — prevents SMTP throttling
    },
  }
);

// ─── Worker Event Hooks ──────────────────────────────────────────
emailWorker.on("completed", (job) => {
  console.log(`📧 Email job [${job.id}] completed`);
});

emailWorker.on("failed", (job, err) => {
  console.error(`📧 Email job [${job.id}] failed — attempt ${job.attemptsMade}: ${err.message}`);
});

emailWorker.on("error", (err) => {
  console.error("📧 Email worker error:", err.message);
});

// ─── Graceful Shutdown ───────────────────────────────────────────
process.on("SIGINT", async () => {
  await emailWorker.close();
  console.log("🔌 Email worker closed");
  process.exit(0);
});

console.log("✅ Email worker started");