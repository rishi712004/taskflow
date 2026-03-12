import {
  createUser,
  findUserByEmail,
  verifyPassword,
  findUserById,
} from "../models/user.model.js";
import { generateToken } from "../middlewares/auth.middleware.js";
import { redisClient } from "../config/redis.js";

// ─── Signup ──────────────────────────────────────────────────────
export const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validate input
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email and password are required" });
    }

    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: "Invalid email format" });
    }

    // Check duplicate email
    const existing = await findUserByEmail(email);
    if (existing) {
      return res.status(409).json({ error: "Email already in use" });
    }

    const user = await createUser({ name, email, password });
    const token = generateToken(user);

    res.status(201).json({
      message: "Account created successfully",
      user: {
        id:         user.id,
        name:       user.name,
        email:      user.email,
        role:       user.role,
        created_at: user.created_at,
      },
      token,
    });
  } catch (err) {
    console.error("Signup error:", err.message);
    res.status(500).json({ error: "Failed to create account" });
  }
};

// ─── Login ───────────────────────────────────────────────────────
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await findUserByEmail(email);

    // Same error for missing user and wrong password — prevents user enumeration
    if (!user || !(await verifyPassword(password, user.password))) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: "Account deactivated" });
    }

    const token = generateToken(user);

    // Cache user session in Redis for fast lookups
    await redisClient.setEx(
      `session:${user.id}`,
      7 * 24 * 60 * 60, // 7 days in seconds
      JSON.stringify({ id: user.id, email: user.email, role: user.role })
    );

    res.status(200).json({
      message: "Login successful",
      user: {
        id:    user.id,
        name:  user.name,
        email: user.email,
        role:  user.role,
      },
      token,
    });
  } catch (err) {
    console.error("Login error:", err.message);
    res.status(500).json({ error: "Failed to login" });
  }
};

// ─── Get Me ──────────────────────────────────────────────────────
export const getMe = async (req, res) => {
  try {
    // req.user is already attached by authenticate middleware
    const user = await findUserById(req.user.id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.status(200).json({
      user: {
        id:         user.id,
        name:       user.name,
        email:      user.email,
        role:       user.role,
        created_at: user.created_at,
      },
    });
  } catch (err) {
    console.error("GetMe error:", err.message);
    res.status(500).json({ error: "Failed to fetch user" });
  }
};

// ─── Logout ──────────────────────────────────────────────────────
export const logout = async (req, res) => {
  try {
    // Remove session from Redis
    await redisClient.del(`session:${req.user.id}`);

    res.status(200).json({ message: "Logged out successfully" });
  } catch (err) {
    console.error("Logout error:", err.message);
    res.status(500).json({ error: "Failed to logout" });
  }
};