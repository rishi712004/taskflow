"use client";

import { useSocket, SOCKET_STATUS } from "@/hooks/useSocket";
import { cn }                       from "@/lib/utils";

// ─── Dot Indicator ────────────────────────────────────────────────
const Dot = ({ className }) => (
  <span className={cn("inline-block w-2 h-2 rounded-full flex-shrink-0", className)} />
);

// ─── Variants ────────────────────────────────────────────────────
// "badge"  — pill with icon + label (for sidebar, settings)
// "dot"    — just the dot (for tight spaces)
// "inline" — dot + label inline (for nav bars)

export const LiveStatusBadge = ({ variant = "badge", className }) => {
  const { status } = useSocket();

  // ── Config per status ────────────────────────────────────────
  const config = {
    [SOCKET_STATUS.CONNECTED]: {
      dot:   "bg-green-400 animate-pulse",
      pill:  "bg-green-50 border-green-200 text-green-700",
      label: "Live",
      title: "Real-time updates active",
    },
    [SOCKET_STATUS.CONNECTING]: {
      dot:   "bg-yellow-400 animate-pulse",
      pill:  "bg-yellow-50 border-yellow-200 text-yellow-700",
      label: "Connecting",
      title: "Establishing connection...",
    },
    [SOCKET_STATUS.DISCONNECTED]: {
      dot:   "bg-red-400",
      pill:  "bg-red-50 border-red-200 text-red-700",
      label: "Offline",
      title: "Real-time updates unavailable",
    },
    [SOCKET_STATUS.ERROR]: {
      dot:   "bg-red-400",
      pill:  "bg-red-50 border-red-200 text-red-700",
      label: "Error",
      title: "Connection error — retrying",
    },
  };

  const c = config[status] || config[SOCKET_STATUS.DISCONNECTED];

  // ── Dot only ─────────────────────────────────────────────────
  if (variant === "dot") {
    return (
      <span title={c.title} className={cn("inline-flex items-center", className)}>
        <Dot className={c.dot} />
      </span>
    );
  }

  // ── Inline (dot + label, no pill background) ──────────────────
  if (variant === "inline") {
    return (
      <span
        title={c.title}
        className={cn("inline-flex items-center gap-1.5 text-xs font-medium", className)}
      >
        <Dot className={c.dot} />
        <span className={cn(
          status === SOCKET_STATUS.CONNECTED    ? "text-green-600"  :
          status === SOCKET_STATUS.CONNECTING   ? "text-yellow-600" :
          "text-red-600"
        )}>
          {c.label}
        </span>
      </span>
    );
  }

  // ── Badge (default) — pill with dot + label ───────────────────
  return (
    <span
      title={c.title}
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1",
        "rounded-full border text-xs font-medium",
        c.pill,
        className
      )}
    >
      <Dot className={c.dot} />
      {c.label}
    </span>
  );
};

// ─── Job Progress Badge ───────────────────────────────────────────
// Shows live progress % for an active job
export const JobProgressBadge = ({ progress = 0, status }) => {
  if (status !== "active") return null;

  return (
    <div className="flex items-center gap-2">
      {/* Progress bar */}
      <div className="w-24 h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue-500 rounded-full animate-gradient transition-all duration-500"
          style={{
            width: `${progress}%`,
            backgroundImage: "linear-gradient(90deg, #3B82F6, #6366F1, #3B82F6)",
          }}
        />
      </div>
      <span className="text-xs font-medium text-blue-600 tabular-nums">
        {progress}%
      </span>
    </div>
  );
};

// ─── Job Status Badge ─────────────────────────────────────────────
// Reusable status pill for any job status
export const JobStatusBadge = ({ status, progress, className }) => {
  const colors = {
    waiting:   "bg-yellow-50  border-yellow-200 text-yellow-700",
    active:    "bg-blue-50    border-blue-200   text-blue-700",
    completed: "bg-green-50   border-green-200  text-green-700",
    failed:    "bg-red-50     border-red-200    text-red-700",
    dead:      "bg-gray-50    border-gray-200   text-gray-700",
  };

  const dots = {
    waiting:   "bg-yellow-400",
    active:    "bg-blue-400 animate-pulse",
    completed: "bg-green-400",
    failed:    "bg-red-400",
    dead:      "bg-gray-400",
  };

  const labels = {
    waiting:   "Waiting",
    active:    "Running",
    completed: "Completed",
    failed:    "Failed",
    dead:      "Dead",
  };

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1",
        "rounded-full border text-xs font-medium",
        colors[status] || colors.dead,
        className
      )}>
        <Dot className={dots[status] || dots.dead} />
        {labels[status] || status}
      </span>

      {/* Show progress bar inline when active */}
      {status === "active" && (
        <JobProgressBadge progress={progress} status={status} />
      )}
    </div>
  );
};

export default LiveStatusBadge;