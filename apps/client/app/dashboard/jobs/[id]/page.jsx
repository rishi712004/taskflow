// apps/client/app/dashboard/jobs/[id]/page.jsx
"use client";

import { useEffect }                  from "react";
import { useParams }                  from "next/navigation";
import Link                           from "next/link";
import { useJob, invalidateJobCache } from "@/hooks/useJobs";
import { useJobSocket }               from "@/hooks/useSocket";
import { RetryButton }                from "@/components/RetryButton";
import { JobStatusBadge, JobProgressBadge } from "@/components/LiveStatusBadge";
import {
  cn, formatDate, timeAgo,
  duration, typeIcons,
  getPriorityLabel, priorityColors,
  formatBytes,
} from "@/lib/utils";

// ─── Detail Row ───────────────────────────────────────────────────
const DetailRow = ({ label, value, className }) => (
  <div className="flex items-start justify-between gap-4 py-3 border-b border-gray-100 last:border-0">
    <span className="text-sm text-gray-500 flex-shrink-0 w-36">{label}</span>
    <span className={cn("text-sm font-medium text-gray-900 text-right break-all", className)}>
      {value || "—"}
    </span>
  </div>
);

// ─── Section Card ─────────────────────────────────────────────────
const Card = ({ title, icon, children, className }) => (
  <div className={cn("bg-white rounded-xl border border-gray-200 shadow-sm p-5", className)}>
    {title && (
      <h3 className="text-sm font-semibold text-gray-900 mb-4 flex items-center gap-2">
        {icon && <span>{icon}</span>}
        {title}
      </h3>
    )}
    {children}
  </div>
);

// ─── JSON Viewer ──────────────────────────────────────────────────
const JsonViewer = ({ data, label }) => {
  if (!data || Object.keys(data).length === 0) return null;
  return (
    <div>
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">{label}</p>
      <pre className={cn(
        "text-xs bg-gray-50 border border-gray-200 rounded-lg p-3",
        "overflow-x-auto text-gray-700 leading-relaxed"
      )}>
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
};

// ─── Skeleton ─────────────────────────────────────────────────────
const Skeleton = () => (
  <div className="space-y-6 max-w-4xl mx-auto">
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 rounded-lg animate-shimmer" />
      <div className="space-y-2">
        <div className="h-5 w-48 rounded animate-shimmer" />
        <div className="h-3 w-32 rounded animate-shimmer" />
      </div>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        {Array(3).fill(0).map((_, i) => (
          <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
            <div className="h-4 w-24 rounded animate-shimmer" />
            {Array(4).fill(0).map((_, j) => (
              <div key={j} className="flex justify-between py-2 border-b border-gray-100">
                <div className="h-3 w-24 rounded animate-shimmer" />
                <div className="h-3 w-32 rounded animate-shimmer" />
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="space-y-6">
        {Array(2).fill(0).map((_, i) => (
          <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 space-y-3">
            <div className="h-4 w-20 rounded animate-shimmer" />
            <div className="h-20 rounded animate-shimmer" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

// ─── Job Detail Page ──────────────────────────────────────────────
export default function JobDetailPage() {
  const { id } = useParams();

  const { job, isLoading, refresh } = useJob(id);
  const { jobUpdate }               = useJobSocket(id);

  useEffect(() => {
    if (jobUpdate) invalidateJobCache(id);
  }, [jobUpdate, id]);

  if (isLoading) return <Skeleton />;

  if (!job) return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <span className="text-5xl">🔍</span>
      <p className="text-lg font-semibold text-gray-700">Job not found</p>
      <p className="text-sm text-gray-400">This job may have been deleted</p>
      <Link
        href="/dashboard/jobs"
        className="px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-all"
      >
        Back to Jobs
      </Link>
    </div>
  );

  const priorityLabel = getPriorityLabel(job.priority);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">

      {/* ── Header ──────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/dashboard/jobs"
            className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-all flex-shrink-0"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </Link>
          <div className="w-10 h-10 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center text-xl flex-shrink-0">
            {typeIcons[job.type] || "⚙️"}
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-gray-900 truncate">{job.name}</h2>
            <p className="text-sm text-gray-500 capitalize">
              {job.type} job · {timeAgo(job.created_at)}
            </p>
          </div>
        </div>
        <button
          onClick={refresh}
          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all flex-shrink-0"
          title="Refresh"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        </button>
      </div>

      {/* ── Live Progress Bar ────────────────────────────────────── */}
      {job.status === "active" && (
        <Card className="animate-fade-in">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
              <span className="text-sm font-semibold text-blue-700">Running...</span>
            </div>
            <JobProgressBadge progress={job.progress} status={job.status} />
          </div>
          <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full animate-gradient transition-all duration-700"
              style={{
                width: `${job.progress || 0}%`,
                backgroundImage: "linear-gradient(90deg, #3B82F6, #6366F1, #3B82F6)",
                backgroundSize: "200% 100%",
              }}
            />
          </div>
          <p className="text-xs text-gray-400 mt-2 text-right tabular-nums">
            {job.progress}% complete
          </p>
        </Card>
      )}

      {/* ── Retry Banner ────────────────────────────────────────── */}
      {["failed", "dead"].includes(job.status) && (
        <RetryButton
          jobId={job.id}
          jobStatus={job.status}
          variant="banner"
          onSuccess={() => refresh()}
        />
      )}

      {/* ── Main Grid ───────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Left Column ───────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-6">

          {/* Status Card */}
          <Card title="Status" icon="📌">
            <div className="flex items-center gap-3 mb-4">
              <JobStatusBadge status={job.status} progress={job.progress} />
              {job.status === "active" && (
                <span className="text-xs text-blue-500 animate-pulse font-medium">
                  Live updates active
                </span>
              )}
            </div>
            {job.status !== "waiting" && (
              <div className="mb-4">
                <div className="flex justify-between mb-1">
                  <span className="text-xs text-gray-400">Progress</span>
                  <span className="text-xs font-medium text-gray-600 tabular-nums">
                    {job.progress}%
                  </span>
                </div>
                <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-700",
                      job.status === "completed" ? "bg-green-500" :
                      job.status === "failed"    ? "bg-red-400"   :
                      job.status === "dead"      ? "bg-gray-400"  :
                      "bg-blue-500"
                    )}
                    style={{ width: `${job.progress || 0}%` }}
                  />
                </div>
              </div>
            )}
            <DetailRow label="Attempts"     value={`${job.attempts} of ${job.max_attempts}`} />
            <DetailRow label="Priority"     value={<span className={priorityColors[priorityLabel]}>{priorityLabel}</span>} />
            <DetailRow label="Queue Job ID" value={<span className="font-mono text-xs text-gray-500">{job.queue_job_id || "Pending"}</span>} />
          </Card>

          {/* Timeline Card */}
          <Card title="Timeline" icon="🕐">
            <DetailRow label="Created"   value={formatDate(job.created_at)} />
            <DetailRow label="Started"   value={formatDate(job.started_at)} />
            <DetailRow label="Completed" value={formatDate(job.completed_at)} />
            <DetailRow
              label="Duration"
              value={duration(job.started_at, job.completed_at)}
              className={job.status === "completed" ? "text-green-600" : ""}
            />
            {job.scheduled_at && (
              <DetailRow label="Scheduled For" value={formatDate(job.scheduled_at)} />
            )}
          </Card>

          {/* Payload Card */}
          <Card title="Payload" icon="📦">
            {job.payload && Object.keys(job.payload).length > 0
              ? <JsonViewer data={job.payload} label="Input Payload" />
              : <p className="text-sm text-gray-400">No payload data</p>
            }
          </Card>

          {/* Result Card */}
          {job.result && (
            <Card title="Result" icon="✅" className="animate-fade-in">
              <JsonViewer data={job.result} label="Output Result" />

              <div className="mt-4 pt-4 border-t border-gray-100">
  <a
    href={`${process.env.NEXT_PUBLIC_API_URL}/uploads/reports/${job.result.filename}`}
    download
    className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 transition-all"
  >
    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
    </svg>
    Download {job.result.format?.toUpperCase()}
  </a>
</div>

              {/* Image result sizes */}
              {job.type === "image" && job.result?.processedSize && (
                <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 gap-3">
                  <div className="p-3 bg-gray-50 rounded-lg text-center">
                    <p className="text-xs text-gray-400">Original</p>
                    <p className="text-sm font-semibold text-gray-700">
                      {formatBytes(job.result.originalSize)}
                    </p>
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg text-center">
                    <p className="text-xs text-gray-400">Processed</p>
                    <p className="text-sm font-semibold text-green-700">
                      {formatBytes(job.result.processedSize)}
                    </p>
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* Error Card */}
          {job.error && (
            <Card title="Error Details" icon="❌" className="border-red-200 animate-fade-in">
              <div className="p-3 bg-red-50 rounded-lg border border-red-100">
                <p className="text-sm text-red-700 font-mono leading-relaxed break-all">
                  {job.error}
                </p>
              </div>
            </Card>
          )}

        </div>

        {/* ── Right Column ──────────────────────────────────────── */}
        <div className="space-y-6">

          {/* Job Info */}
          <Card title="Job Info" icon="ℹ️">
            <DetailRow
              label="ID"
              value={<span className="font-mono text-xs text-gray-500 break-all">{job.id}</span>}
            />
            <DetailRow label="Type" value={<span className="capitalize">{job.type}</span>} />
            <DetailRow label="Name" value={job.name} />
          </Card>

          {/* Live Updates Indicator */}
          <Card>
            <div className="flex items-center gap-2">
              <div className={cn(
                "w-2 h-2 rounded-full flex-shrink-0",
                job.status === "active" ? "bg-green-400 animate-pulse" : "bg-gray-300"
              )} />
              <p className="text-xs text-gray-500">
                {job.status === "active"
                  ? "Receiving live updates via WebSocket"
                  : "Subscribe to live updates when job is running"}
              </p>
            </div>
          </Card>

          {/* Quick Actions */}
          <Card title="Actions" icon="⚡">
            <div className="space-y-2">
              {["failed", "dead"].includes(job.status) && (
                <RetryButton
                  jobId={job.id}
                  jobStatus={job.status}
                  variant="button"
                  onSuccess={refresh}
                  className="w-full justify-center"
                />
              )}
              <Link
                href="/dashboard/jobs"
                className="flex items-center justify-center gap-2 w-full px-4 py-2 rounded-lg text-sm font-medium text-gray-600 border border-gray-300 hover:bg-gray-50 transition-all"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
                All Jobs
              </Link>
              <Link
                href={`/dashboard/jobs/new?type=${job.type}`}
                className="flex items-center justify-center gap-2 w-full px-4 py-2 rounded-lg text-sm font-medium text-gray-600 border border-gray-300 hover:bg-gray-50 transition-all"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                New {job.type} Job
              </Link>
            </div>
          </Card>

        </div>
      </div>
    </div>
  );
}