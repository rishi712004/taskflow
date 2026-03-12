import { clsx }        from "clsx";
import { twMerge }     from "tailwind-merge";
import { formatDistanceToNow, format, parseISO } from "date-fns";

// ─── Tailwind Class Merger ───────────────────────────────────────
// Merges Tailwind classes without conflicts
// Usage: cn("px-4 py-2", isActive && "bg-blue-500")
export const cn = (...inputs) => twMerge(clsx(inputs));

// ─── Job Status Helpers ──────────────────────────────────────────
export const JOB_STATUS = {
  WAITING:   "waiting",
  ACTIVE:    "active",
  COMPLETED: "completed",
  FAILED:    "failed",
  DEAD:      "dead",
};

export const JOB_TYPES = {
  EMAIL:  "email",
  IMAGE:  "image",
  REPORT: "report",
};

// Status → Tailwind color classes
export const statusColors = {
  waiting:   "bg-yellow-100  text-yellow-800  border-yellow-200",
  active:    "bg-blue-100    text-blue-800    border-blue-200",
  completed: "bg-green-100   text-green-800   border-green-200",
  failed:    "bg-red-100     text-red-800     border-red-200",
  dead:      "bg-gray-100    text-gray-800    border-gray-200",
};

// Status → dot indicator color
export const statusDotColors = {
  waiting:   "bg-yellow-400",
  active:    "bg-blue-400 animate-pulse",
  completed: "bg-green-400",
  failed:    "bg-red-400",
  dead:      "bg-gray-400",
};

// Status → human readable label
export const statusLabels = {
  waiting:   "Waiting",
  active:    "Running",
  completed: "Completed",
  failed:    "Failed",
  dead:      "Dead",
};

// Job type → emoji icon
export const typeIcons = {
  email:  "📧",
  image:  "🖼️",
  report: "📊",
};

// ─── Date Helpers ────────────────────────────────────────────────
// "2 minutes ago"
export const timeAgo = (dateStr) => {
  if (!dateStr) return "—";
  try {
    return formatDistanceToNow(parseISO(dateStr), { addSuffix: true });
  } catch {
    return "—";
  }
};

// "Jan 15, 2024 at 3:45 PM"
export const formatDate = (dateStr) => {
  if (!dateStr) return "—";
  try {
    return format(parseISO(dateStr), "MMM d, yyyy 'at' h:mm a");
  } catch {
    return "—";
  }
};

// "3:45:22 PM"
export const formatTime = (dateStr) => {
  if (!dateStr) return "—";
  try {
    return format(parseISO(dateStr), "h:mm:ss a");
  } catch {
    return "—";
  }
};

// Duration between two dates in human readable form
export const duration = (startStr, endStr) => {
  if (!startStr || !endStr) return "—";
  try {
    const start = parseISO(startStr);
    const end   = parseISO(endStr);
    const ms    = end.getTime() - start.getTime();

    if (ms < 1000)        return `${ms}ms`;
    if (ms < 60000)       return `${(ms / 1000).toFixed(1)}s`;
    if (ms < 3600000)     return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
    return `${Math.floor(ms / 3600000)}h ${Math.floor((ms % 3600000) / 60000)}m`;
  } catch {
    return "—";
  }
};

// ─── Number Helpers ──────────────────────────────────────────────
// 1000 → "1,000"
export const formatNumber = (n) => {
  if (n === null || n === undefined) return "0";
  return Number(n).toLocaleString();
};

// 0.856 → "85.6%"
export const formatPercent = (n) => {
  if (n === null || n === undefined) return "0%";
  return `${Number(n).toFixed(1)}%`;
};

// 1500000 → "1.5MB"
export const formatBytes = (bytes) => {
  if (!bytes) return "0B";
  const units = ["B", "KB", "MB", "GB"];
  const i     = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(1)}${units[i]}`;
};

// ─── String Helpers ──────────────────────────────────────────────
// Truncate long strings
export const truncate = (str, max = 40) => {
  if (!str) return "";
  return str.length > max ? `${str.slice(0, max)}...` : str;
};

// "hello_world" → "Hello World"
export const snakeToTitle = (str) => {
  if (!str) return "";
  return str
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
};

// Capitalize first letter
export const capitalize = (str) => {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
};

// ─── Validation Helpers ──────────────────────────────────────────
export const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

export const isValidPassword = (password) => {
  return password?.length >= 8;
};

// ─── Priority Helpers ────────────────────────────────────────────
export const priorityLabels = {
  0:  "Normal",
  5:  "High",
  10: "Critical",
};

export const getPriorityLabel = (priority) => {
  if (priority >= 10) return "Critical";
  if (priority >= 5)  return "High";
  return "Normal";
};

export const priorityColors = {
  Normal:   "text-gray-500",
  High:     "text-orange-500",
  Critical: "text-red-500",
};