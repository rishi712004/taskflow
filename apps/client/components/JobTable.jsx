
"use client";

import { useState }               from "react";
import Link                       from "next/link";
import { JobStatusBadge }         from "@/components/LiveStatusBadge";
import { useDeleteJob }           from "@/hooks/useJobs";
import {
  cn, timeAgo, formatDate,
  duration, typeIcons,
  getPriorityLabel, priorityColors,
  truncate, formatNumber,
} from "@/lib/utils";

// ─── Table Header Cell ────────────────────────────────────────────
const Th = ({ children, className }) => (
  <th className={cn(
    "px-4 py-3 text-left text-xs font-semibold text-gray-500",
    "uppercase tracking-wide whitespace-nowrap",
    className
  )}>
    {children}
  </th>
);

// ─── Table Data Cell ──────────────────────────────────────────────
const Td = ({ children, className }) => (
  <td className={cn("px-4 py-3 text-sm text-gray-700 whitespace-nowrap", className)}>
    {children}
  </td>
);

// ─── Row Skeleton ─────────────────────────────────────────────────
const RowSkeleton = () => (
  <tr className="border-t border-gray-100">
    {Array(7).fill(0).map((_, i) => (
      <td key={i} className="px-4 py-3">
        <div className={cn(
          "h-4 rounded animate-shimmer",
          i === 0 ? "w-8"  :
          i === 1 ? "w-40" :
          i === 2 ? "w-20" :
          i === 3 ? "w-16" :
          i === 4 ? "w-12" :
          i === 5 ? "w-24" :
          "w-16"
        )} />
      </td>
    ))}
  </tr>
);

// ─── Empty State ──────────────────────────────────────────────────
const EmptyState = ({ filtered }) => (
  <tr>
    <td colSpan={7} className="px-4 py-16 text-center">
      <div className="flex flex-col items-center gap-3">
        <span className="text-4xl">{filtered ? "🔍" : "📭"}</span>
        <p className="text-sm font-medium text-gray-600">
          {filtered ? "No jobs match your filters" : "No jobs yet"}
        </p>
        <p className="text-xs text-gray-400">
          {filtered
            ? "Try adjusting your filters"
            : "Create your first job to get started"}
        </p>
        {!filtered && (
          <Link
            href="/dashboard/jobs/new"
            className="mt-2 px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition-all"
          >
            Create Job
          </Link>
        )}
      </div>
    </td>
  </tr>
);

// ─── Job Table Row ────────────────────────────────────────────────
const JobRow = ({ job, selected, onSelect }) => {
  const { deleteJob, isLoading: isDeleting } = useDeleteJob();

  const handleDelete = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm(`Delete job "${job.name}"?`)) return;
    await deleteJob(job.id);
  };

  const priorityLabel = getPriorityLabel(job.priority);

  return (
    <tr className={cn(
      "border-t border-gray-100 transition-colors",
      "hover:bg-gray-50 group",
      selected && "bg-blue-50 hover:bg-blue-50"
    )}>

      {/* Checkbox */}
      <Td className="w-10 pr-0">
        <input
          type="checkbox"
          checked={selected}
          onChange={() => onSelect(job.id)}
          onClick={(e) => e.stopPropagation()}
          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
        />
      </Td>

      {/* Name + Type */}
      <Td className="max-w-xs">
        <Link
          href={`/dashboard/jobs/${job.id}`}
          className="flex items-center gap-2.5 group/link"
        >
          <span className="text-base flex-shrink-0">{typeIcons[job.type] || "⚙️"}</span>
          <div className="min-w-0">
            <p className="font-medium text-gray-900 truncate group-hover/link:text-blue-600 transition-colors">
              {truncate(job.name, 32)}
            </p>
            <p className="text-xs text-gray-400 capitalize">{job.type}</p>
          </div>
        </Link>
      </Td>

      {/* Status */}
      <Td>
        <JobStatusBadge status={job.status} progress={job.progress} />
      </Td>

      {/* Priority */}
      <Td>
        <span className={cn("text-xs font-medium", priorityColors[priorityLabel])}>
          {priorityLabel}
        </span>
      </Td>

      {/* Attempts */}
      <Td>
        <span className={cn(
          "text-xs font-medium tabular-nums",
          job.attempts >= job.max_attempts ? "text-red-600" : "text-gray-600"
        )}>
          {job.attempts}/{job.max_attempts}
        </span>
      </Td>

      {/* Created */}
      <Td>
        <span title={formatDate(job.created_at)} className="text-gray-500">
          {timeAgo(job.created_at)}
        </span>
      </Td>

      {/* Duration */}
      <Td>
        <span className="text-gray-500 tabular-nums">
          {duration(job.started_at, job.completed_at)}
        </span>
      </Td>

      {/* Actions */}
      <Td className="w-20">
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {/* View */}
          <Link
            href={`/dashboard/jobs/${job.id}`}
            className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
            title="View details"
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </Link>

          {/* Delete */}
          {job.status !== "active" && (
            <button
              onClick={handleDelete}
              disabled={isDeleting}
              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all disabled:cursor-not-allowed"
              title="Delete job"
            >
              {isDeleting ? (
                <svg className="animate-spin h-3.5 w-3.5 text-red-400" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
              ) : (
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              )}
            </button>
          )}
        </div>
      </Td>
    </tr>
  );
};

// ─── Job Table ────────────────────────────────────────────────────
export const JobTable = ({
  jobs        = [],
  isLoading   = false,
  isFiltered  = false,
  onBulkDelete,
}) => {
  const [selected, setSelected] = useState(new Set());
  const { deleteJob }           = useDeleteJob();
  const [bulkDeleting, setBulkDeleting] = useState(false);

  // ── Select Helpers ───────────────────────────────────────────
  const allSelected  = jobs.length > 0 && selected.size === jobs.length;
  const someSelected = selected.size > 0 && !allSelected;

  const toggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelected(allSelected
      ? new Set()
      : new Set(jobs.map((j) => j.id))
    );
  };

  // ── Bulk Delete ──────────────────────────────────────────────
  const handleBulkDelete = async () => {
    const deletable = jobs.filter(
      (j) => selected.has(j.id) && j.status !== "active"
    );

    if (!deletable.length) return;
    if (!confirm(`Delete ${deletable.length} job(s)? This cannot be undone.`)) return;

    setBulkDeleting(true);
    await Promise.allSettled(deletable.map((j) => deleteJob(j.id)));
    setSelected(new Set());
    setBulkDeleting(false);
    if (onBulkDelete) onBulkDelete();
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">

      {/* ── Bulk Action Bar ────────────────────────────────────── */}
      {selected.size > 0 && (
        <div className="flex items-center justify-between px-4 py-3 bg-blue-50 border-b border-blue-100 animate-fade-in">
          <span className="text-sm font-medium text-blue-700">
            {selected.size} job{selected.size > 1 ? "s" : ""} selected
          </span>
          <button
            onClick={handleBulkDelete}
            disabled={bulkDeleting}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 text-white text-xs font-semibold rounded-lg hover:bg-red-700 transition-all disabled:opacity-70"
          >
            {bulkDeleting ? (
              <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
              </svg>
            ) : "🗑️"}
            Delete Selected
          </button>
        </div>
      )}

      {/* ── Table ──────────────────────────────────────────────── */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px]">

          {/* Head */}
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <Th className="w-10 pr-0">
                <input
                  type="checkbox"
                  checked={allSelected}
                  ref={(el) => { if (el) el.indeterminate = someSelected; }}
                  onChange={toggleAll}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                />
              </Th>
              <Th>Job</Th>
              <Th>Status</Th>
              <Th>Priority</Th>
              <Th>Attempts</Th>
              <Th>Created</Th>
              <Th>Duration</Th>
              <Th className="w-20">Actions</Th>
            </tr>
          </thead>

          {/* Body */}
          <tbody>
            {isLoading
              ? Array(5).fill(0).map((_, i) => <RowSkeleton key={i} />)
              : jobs.length === 0
              ? <EmptyState filtered={isFiltered} />
              : jobs.map((job) => (
                  <JobRow
                    key={job.id}
                    job={job}
                    selected={selected.has(job.id)}
                    onSelect={toggleSelect}
                  />
                ))
            }
          </tbody>

        </table>
      </div>

      {/* ── Footer ─────────────────────────────────────────────── */}
      {jobs.length > 0 && (
        <div className="px-4 py-3 border-t border-gray-100 bg-gray-50">
          <p className="text-xs text-gray-400">
            Showing <span className="font-semibold text-gray-600">{formatNumber(jobs.length)}</span> job{jobs.length !== 1 ? "s" : ""}
            {selected.size > 0 && (
              <span className="ml-2 text-blue-600 font-medium">
                · {selected.size} selected
              </span>
            )}
          </p>
        </div>
      )}
    </div>
  );
};

export default JobTable;