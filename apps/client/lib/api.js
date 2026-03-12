// apps/client/lib/api.js
import axios from "axios";

// ─── Base Instance ───────────────────────────────────────────────
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// ─── Request Interceptor — attach JWT token ──────────────────────
api.interceptors.request.use(
  (config) => {
    // Only runs on client side
    if (typeof window !== "undefined") {
      const token = localStorage.getItem("taskflow_token");
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response Interceptor — handle errors globally ──────────────
api.interceptors.response.use(
  (response) => response.data, // unwrap data automatically
  (error) => {
    const status  = error.response?.status;
    const message = error.response?.data?.error || error.message;

    // Token expired or invalid — force logout
    if (status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("taskflow_token");
        localStorage.removeItem("taskflow_user");
        window.location.href = "/login";
      }
    }

    // Return a clean error object — no raw Axios errors in components
    return Promise.reject({ status, message });
  }
);

// ─── Auth ────────────────────────────────────────────────────────
export const authAPI = {
  signup: (data)  => api.post("/auth/signup", data),
  login:  (data)  => api.post("/auth/login",  data),
  me:     ()      => api.get("/auth/me"),
  logout: ()      => api.post("/auth/logout"),
};

// ─── Jobs ────────────────────────────────────────────────────────
export const jobsAPI = {
  create:  (data)               => api.post("/jobs", data),
  getAll:  (params)             => api.get("/jobs", { params }),
  getById: (id)                 => api.get(`/jobs/${id}`),
  getStats:()                   => api.get("/jobs/stats"),
  retry:   (id)                 => api.post(`/jobs/${id}/retry`),
  delete:  (id)                 => api.delete(`/jobs/${id}`),
};

// ─── Metrics ─────────────────────────────────────────────────────
export const metricsAPI = {
  me:     () => api.get("/metrics/me"),
  system: () => api.get("/metrics/system"),
};

// ─── Token Helpers ───────────────────────────────────────────────
export const saveAuth = (token, user) => {
  localStorage.setItem("taskflow_token", token);
  localStorage.setItem("taskflow_user", JSON.stringify(user));
};

export const clearAuth = () => {
  localStorage.removeItem("taskflow_token");
  localStorage.removeItem("taskflow_user");
};

export const getStoredUser = () => {
  if (typeof window === "undefined") return null;
  try {
    const user = localStorage.getItem("taskflow_user");
    return user ? JSON.parse(user) : null;
  } catch {
    return null;
  }
};

export const getStoredToken = () => {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("taskflow_token");
};

export default api;