import { query } from "../config/db.js";
import bcrypt from "bcryptjs";

// ─── Create Table ────────────────────────────────────────────────
export const createUsersTable = async () => {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name        VARCHAR(100)  NOT NULL,
      email       VARCHAR(255)  NOT NULL UNIQUE,
      password    VARCHAR(255)  NOT NULL,
      role        VARCHAR(20)   NOT NULL DEFAULT 'user',  -- 'user' | 'admin'
      is_active   BOOLEAN       NOT NULL DEFAULT true,
      created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
      updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW()
    );

    -- Auto-update updated_at on row change
    CREATE OR REPLACE FUNCTION update_updated_at()
    RETURNS TRIGGER AS $$
    BEGIN
      NEW.updated_at = NOW();
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;

    DROP TRIGGER IF EXISTS users_updated_at ON users;
    CREATE TRIGGER users_updated_at
      BEFORE UPDATE ON users
      FOR EACH ROW EXECUTE FUNCTION update_updated_at();
  `);

  console.log("✅ Users table ready");
};

// ─── Create User ─────────────────────────────────────────────────
export const createUser = async ({ name, email, password }) => {
  const salt = await bcrypt.genSalt(12);
  const hashedPassword = await bcrypt.hash(password, salt);

  const { rows } = await query(
    `INSERT INTO users (name, email, password)
     VALUES ($1, $2, $3)
     RETURNING id, name, email, role, is_active, created_at`,
    [name, email, hashedPassword]
  );

  return rows[0];
};

// ─── Find By Email ────────────────────────────────────────────────
export const findUserByEmail = async (email) => {
  const { rows } = await query(
    `SELECT * FROM users WHERE email = $1 AND is_active = true`,
    [email]
  );
  return rows[0] || null;
};

// ─── Find By ID ───────────────────────────────────────────────────
export const findUserById = async (id) => {
  const { rows } = await query(
    `SELECT id, name, email, role, is_active, created_at
     FROM users WHERE id = $1`,
    [id]
  );
  return rows[0] || null;
};

// ─── Verify Password ──────────────────────────────────────────────
export const verifyPassword = async (plainPassword, hashedPassword) => {
  return bcrypt.compare(plainPassword, hashedPassword);
};

// ─── Deactivate User ──────────────────────────────────────────────
export const deactivateUser = async (id) => {
  const { rows } = await query(
    `UPDATE users SET is_active = false WHERE id = $1
     RETURNING id, email, is_active`,
    [id]
  );
  return rows[0] || null;
};