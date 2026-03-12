
"use client";

import Link                         from "next/link";
import { JobStatusBadge }           from "@/components/LiveStatusBadge";
import { useDeleteJob }             from "@/hooks/useJobs";
import {
  cn, timeAgo, formatDate,
  duration, typeIcons,
  getPriorityLabel, priorityColors,
  truncate,
} from "@/lib/utils";

// ─── Meta Item ────────────────────────────────────────────────────
const MetaItem = ({ label, value, className }) => (
  <div className="flex flex-col gap-0.5">
    <span className="text-xs text-gray-400 uppercase tracking-wide">{label}</span>
    <span className={cn("text-xs font-medium text-gray-700", className)}>{value}</span>
  </div>
);

// ─── Job Card ─────────────────────────────────────────────────────
export const JobCard = ({ job, onDelete }) => {
  const { deleteJob, isLoading: isDeleting } = useDeleteJob();

  const handleDelete = async (e) => {
    e.preventDefault();  // prevent Link navigation
    e.stopPropagation();

    if (!confirm(`Delete job "${job.name}"? This cannot be undone.`)) return;

    const result = await deleteJob(job.id);
    if (result.success && onDelete) onDelete(job.id);
  };

  const priorityLabel = getPriorityLabel(job.priority);

  return (
    <Link
      href={`/dashboard/jobs/${job.id}`}
      className={cn(
        "block bg-white rounded-xl border border-gray-200 shadow-sm p-5",
        "hover:shadow-md hover:border-gray-300 hover:-translate-y-0.5",
        "transition-all duration-200 group animate-fade-in"
      )}
    >
      {/* ── Header ─────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          {/* Type Icon */}
          <div className="w-10 h-10 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center flex-shrink-0 text-xl">
            {typeIcons[job.type] || "⚙️"}
          </div>

          {/* Name + Type */}
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-gray-900 truncate group-hover:text-blue-600 transition-colors">
              {truncate(job.name, 36)}
            </h3>
            <p className="text-xs text-gray-400 capitalize mt-0.5">{job.type} job</p>
          </div>
        </div>

        {/* Delete Button */}
        {job.status !== "active" && (
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className={cn(
              "p-1.5 rounded-lg transition-all flex-shrink-0",
              "text-gray-300 hover:text-red-500 hover:bg-red-50",
              "opacity-0 group-hover:opacity-100", // only visible on card hover
              isDeleting && "opacity-100 cursor-not-allowed"
            )}
            title="Delete job"
          >
            {isDeleting ? (
              <svg className="animate-spin h-4 w-4 text-red-400" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
              </svg>
            ) : (
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            )}
          </button>
        )}
      </div>

      {/* ── Status + Progress ───────────────────────────────────── */}
      <div className="mb-4">
        <JobStatusBadge status={job.status} progress={job.progress} />
      </div>

      {/* ── Progress Bar (always visible) ──────────────────────── */}
      {job.status !== "waiting" && (
        <div className="mb-4">
          <div className="flex justify-between items-center mb-1">
            <span className="text-xs text-gray-400">Progress</span>
            <span className="text-xs font-medium text-gray-600 tabular-nums">{job.progress}%</span>
          </div>
          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-700",
                job.status === "completed" ? "bg-green-500" :
                job.status === "failed"    ? "bg-red-500"   :
                job.status === "dead"      ? "bg-gray-400"  :
                "bg-blue-500 animate-gradient"
              )}
              style={{
                width: `${job.progress || 0}%`,
                ...(job.status === "active" && {
                  backgroundImage: "linear-gradient(90deg, #3B82F6, #6366F1, #3B82F6)",
                  backgroundSize: "200% 100%",
                }),
              }}
            />
          </div>
        </div>
      )}

      {/* ── Meta Grid ──────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <MetaItem
          label="Attempts"
          value={`${job.attempts} / ${job.max_attempts}`}
          className={job.attempts >= job.max_attempts ? "text-red-600" : ""}
        />
        <MetaItem
          label="Priority"
          value={priorityLabel}
          className={priorityColors[priorityLabel]}
        />
        <MetaItem
          label="Created"
          value={timeAgo(job.created_at)}
        />
        <MetaItem
          label="Duration"
          value={duration(job.started_at, job.completed_at)}
        />
      </div>

      {/* ── Error Message ───────────────────────────────────────── */}
      {job.error && (
        <div className="mt-2 p-2.5 bg-red-50 border border-red-100 rounded-lg">
          <p className="text-xs text-red-600 font-medium mb-0.5">Last Error</p>
          <p className="text-xs text-red-500 line-clamp-2">{job.error}</p>
        </div>
      )}

      {/* ── Footer ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
        <span className="text-xs text-gray-400" title={formatDate(job.created_at)}>
          {timeAgo(job.created_at)}
        </span>
        <span className="text-xs text-blue-500 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
          View details →
        </span>
      </div>
    </Link>
  );
};

// ─── Job Card Skeleton ────────────────────────────────────────────
export const JobCardSkeleton = () => (
  <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4">
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg animate-shimmer flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="h-4 w-3/4 rounded animate-shimmer" />
        <div className="h-3 w-1/3 rounded animate-shimmer" />
      </div>
    </div>
    <div className="h-6 w-24 rounded-full animate-shimmer" />
    <div className="h-1.5 w-full rounded-full animate-shimmer" />
    <div className="grid grid-cols-2 gap-3">
      {Array(4).fill(0).map((_, i) => (
        <div key={i} className="space-y-1">
          <div className="h-3 w-12 rounded animate-shimmer" />
          <div className="h-3 w-16 rounded animate-shimmer" />
        </div>
      ))}
    </div>
    <div className="h-px bg-gray-100" />
    <div className="h-3 w-20 rounded animate-shimmer" />
  </div>
);

export default JobCard;