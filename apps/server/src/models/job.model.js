import { query, getClient } from "../config/db.js";

// ─── Create Table ────────────────────────────────────────────────
export const createJobsTable = async () => {
  await query(`
    CREATE TABLE IF NOT EXISTS jobs (
      id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id       UUID          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name          VARCHAR(255)  NOT NULL,
      type          VARCHAR(50)   NOT NULL,   -- 'email' | 'image' | 'report'
      status        VARCHAR(20)   NOT NULL DEFAULT 'waiting',
      -- 'waiting' | 'active' | 'completed' | 'failed' | 'dead'
      priority      INTEGER       NOT NULL DEFAULT 0,  -- higher = more urgent
      payload       JSONB         NOT NULL DEFAULT '{}',
      result        JSONB,
      error         TEXT,
      attempts      INTEGER       NOT NULL DEFAULT 0,
      max_attempts  INTEGER       NOT NULL DEFAULT 3,
      progress      INTEGER       NOT NULL DEFAULT 0,  -- 0-100
      queue_job_id  VARCHAR(255),                      -- BullMQ job ID reference
      scheduled_at  TIMESTAMPTZ,                       -- for delayed jobs
      started_at    TIMESTAMPTZ,
      completed_at  TIMESTAMPTZ,
      created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
      updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW()
    );

    -- Index for fast user job lookups
    CREATE INDEX IF NOT EXISTS idx_jobs_user_id ON jobs(user_id);

    -- Index for status filtering
    CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);

    -- Index for queue job lookups
    CREATE INDEX IF NOT EXISTS idx_jobs_queue_job_id ON jobs(queue_job_id);

    -- Auto update updated_at
    DROP TRIGGER IF EXISTS jobs_updated_at ON jobs;
    CREATE TRIGGER jobs_updated_at
      BEFORE UPDATE ON jobs
      FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  `);

  console.log("✅ Jobs table ready");
};

// ─── Create Job ──────────────────────────────────────────────────
export const createJob = async ({ user_id, name, type, payload, priority = 0, max_attempts = 3, scheduled_at = null }) => {
  const { rows } = await query(
    `INSERT INTO jobs (user_id, name, type, payload, priority, max_attempts, scheduled_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [user_id, name, type, JSON.stringify(payload), priority, max_attempts, scheduled_at]
  );
  return rows[0];
};

// ─── Get All Jobs For User ───────────────────────────────────────
export const getJobsByUser = async (user_id, { status, type, limit = 20, offset = 0 } = {}) => {
  let baseQuery = `SELECT * FROM jobs WHERE user_id = $1`;
  const params = [user_id];

  if (status) {
    params.push(status);
    baseQuery += ` AND status = $${params.length}`;
  }

  if (type) {
    params.push(type);
    baseQuery += ` AND type = $${params.length}`;
  }

  params.push(limit, offset);
  baseQuery += ` ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`;

  const { rows } = await query(baseQuery, params);
  return rows;
};

// ─── Get Job By ID ───────────────────────────────────────────────
export const getJobById = async (id, user_id) => {
  const { rows } = await query(
    `SELECT * FROM jobs WHERE id = $1 AND user_id = $2`,
    [id, user_id]
  );
  return rows[0] || null;
};

// ─── Update Job Status ───────────────────────────────────────────
export const updateJobStatus = async (queue_job_id, { status, result, error, progress, attempts }) => {
  const fields = [];
  const params = [];

  if (status !== undefined)   { params.push(status);   fields.push(`status = $${params.length}`); }
  if (result !== undefined)   { params.push(JSON.stringify(result)); fields.push(`result = $${params.length}`); }
  if (error !== undefined)    { params.push(error);    fields.push(`error = $${params.length}`); }
  if (progress !== undefined) { params.push(progress); fields.push(`progress = $${params.length}`); }
  if (attempts !== undefined) { params.push(attempts); fields.push(`attempts = $${params.length}`); }

  // Set timestamps based on status
  if (status === "active")    fields.push(`started_at = NOW()`);
  if (status === "completed" || status === "failed" || status === "dead")
                              fields.push(`completed_at = NOW()`);

  params.push(queue_job_id);
  const { rows } = await query(
    `UPDATE jobs SET ${fields.join(", ")} WHERE queue_job_id = $${params.length} RETURNING *`,
    params
  );
  return rows[0] || null;
};

// ─── Link BullMQ Job ID ──────────────────────────────────────────
export const linkQueueJobId = async (id, queue_job_id) => {
  const { rows } = await query(
    `UPDATE jobs SET queue_job_id = $1 WHERE id = $2 RETURNING *`,
    [queue_job_id, id]
  );
  return rows[0] || null;
};

// ─── Get Job Stats For User ──────────────────────────────────────
export const getJobStats = async (user_id) => {
  const { rows } = await query(
    `SELECT
      COUNT(*)                                          AS total,
      COUNT(*) FILTER (WHERE status = 'waiting')        AS waiting,
      COUNT(*) FILTER (WHERE status = 'active')         AS active,
      COUNT(*) FILTER (WHERE status = 'completed')      AS completed,
      COUNT(*) FILTER (WHERE status = 'failed')         AS failed,
      COUNT(*) FILTER (WHERE status = 'dead')           AS dead
     FROM jobs WHERE user_id = $1`,
    [user_id]
  );
  return rows[0];
};

// ─── Delete Job ──────────────────────────────────────────────────
export const deleteJob = async (id, user_id) => {
  const { rows } = await query(
    `DELETE FROM jobs WHERE id = $1 AND user_id = $2 RETURNING id`,
    [id, user_id]
  );
  return rows[0] || null;
};