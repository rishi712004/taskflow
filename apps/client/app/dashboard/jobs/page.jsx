// apps/client/app/dashboard/jobs/page.jsx
"use client";

import { useState, useEffect }        from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link                           from "next/link";
import { useJobs }                    from "@/hooks/useJobs";
import { JobTable }                   from "@/components/JobTable";
import { JobCard, JobCardSkeleton }   from "@/components/JobCard";
import { cn, formatNumber }           from "@/lib/utils";

const STATUS_FILTERS = [
  { value: "",          label: "All"       },
  { value: "waiting",   label: "Waiting"   },
  { value: "active",    label: "Running"   },
  { value: "completed", label: "Completed" },
  { value: "failed",    label: "Failed"    },
  { value: "dead",      label: "Dead"      },
];

const TYPE_FILTERS = [
  { value: "",       label: "All Types" },
  { value: "email",  label: "📧 Email"  },
  { value: "image",  label: "🖼️ Image"  },
  { value: "report", label: "📊 Report" },
];

const PAGE_SIZES = [10, 20, 50];

const ViewToggle = ({ view, onChange }) => (
  <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-lg">
    {[
      { value: "table", icon: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M3 14h18M3 6h18M3 18h18"/>
        </svg>
      )},
      { value: "grid", icon: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/>
        </svg>
      )},
    ].map(({ value, icon }) => (
      <button
        key={value}
        onClick={() => onChange(value)}
        className={cn(
          "p-1.5 rounded-md transition-all",
          view === value ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
        )}
      >
        {icon}
      </button>
    ))}
  </div>
);

export default function JobsPage() {
  const router       = useRouter();
  const searchParams = useSearchParams();

  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [type,   setType]   = useState(searchParams.get("type")   || "");
  const [limit,  setLimit]  = useState(Number(searchParams.get("limit")) || 20);
  const [offset, setOffset] = useState(Number(searchParams.get("offset")) || 0);
  const [view,   setView]   = useState("table");

  const { jobs, isLoading, refresh } = useJobs({
    status: status || undefined,
    type:   type   || undefined,
    limit,
    offset,
  });

  useEffect(() => {
    const params = new URLSearchParams();
    if (status) params.set("status", status);
    if (type)   params.set("type",   type);
    if (limit !== 20)  params.set("limit",  limit);
    if (offset !== 0)  params.set("offset", offset);
    router.replace(`/dashboard/jobs?${params.toString()}`, { scroll: false });
  }, [status, type, limit, offset]);

  const handleStatusChange = (val) => { setStatus(val); setOffset(0); };
  const handleTypeChange   = (val) => { setType(val);   setOffset(0); };

  const isFiltered  = !!status || !!type;
  const currentPage = Math.floor(offset / limit) + 1;
  const hasNextPage = jobs.length === limit;
  const hasPrevPage = offset > 0;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">All Jobs</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {isLoading ? "Loading..." : `${formatNumber(jobs.length)} job${jobs.length !== 1 ? "s" : ""}${isFiltered ? " (filtered)" : ""}`}
          </p>
        </div>
        <Link
          href="/dashboard/jobs/new"
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 transition-all shadow-sm"
        >
          <span>+</span> New Job
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
        <div className="flex flex-wrap items-center gap-3">

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-medium text-gray-500">Status:</span>
            <div className="flex gap-1 flex-wrap">
              {STATUS_FILTERS.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => handleStatusChange(value)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                    status === value ? "bg-blue-600 text-white shadow-sm" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="hidden md:block h-6 w-px bg-gray-200" />

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-medium text-gray-500">Type:</span>
            <div className="flex gap-1 flex-wrap">
              {TYPE_FILTERS.map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => handleTypeChange(value)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-medium transition-all",
                    type === value ? "bg-blue-600 text-white shadow-sm" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1" />

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-gray-500">Show:</span>
            <select
              value={limit}
              onChange={(e) => { setLimit(Number(e.target.value)); setOffset(0); }}
              className="text-xs border border-gray-200 rounded-lg px-2 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {PAGE_SIZES.map((s) => (
                <option key={s} value={s}>{s} per page</option>
              ))}
            </select>
          </div>

          <ViewToggle view={view} onChange={setView} />

          {isFiltered && (
            <button
              onClick={() => { setStatus(""); setType(""); setOffset(0); }}
              className="flex items-center gap-1 text-xs text-gray-500 hover:text-red-600 transition-colors"
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
              </svg>
              Clear
            </button>
          )}

          <button
            onClick={refresh}
            disabled={isLoading}
            className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all disabled:opacity-50"
          >
            <svg className={cn("h-4 w-4", isLoading && "animate-spin")} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
            </svg>
          </button>
        </div>
      </div>

      {view === "table" && (
        <JobTable jobs={jobs} isLoading={isLoading} isFiltered={isFiltered} onBulkDelete={refresh} />
      )}

      {view === "grid" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {isLoading
            ? Array(6).fill(0).map((_, i) => <JobCardSkeleton key={i} />)
            : jobs.length === 0
            ? (
              <div className="col-span-full flex flex-col items-center justify-center py-16 gap-3">
                <span className="text-4xl">{isFiltered ? "🔍" : "📭"}</span>
                <p className="text-sm font-medium text-gray-600">
                  {isFiltered ? "No jobs match your filters" : "No jobs yet"}
                </p>
                {!isFiltered && (
                  <Link href="/dashboard/jobs/new" className="px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-blue-700 transition-all">
                    Create Job
                  </Link>
                )}
              </div>
            )
            : jobs.map((job) => <JobCard key={job.id} job={job} onDelete={refresh} />)
          }
        </div>
      )}

      {(hasPrevPage || hasNextPage) && (
        <div className="flex items-center justify-between bg-white rounded-xl border border-gray-200 shadow-sm px-4 py-3">
          <p className="text-sm text-gray-500">
            Page <span className="font-semibold text-gray-900">{currentPage}</span>
            <span className="mx-1">·</span>
            Showing <span className="font-semibold text-gray-900">{offset + 1}–{offset + jobs.length}</span>
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setOffset(Math.max(0, offset - limit))}
              disabled={!hasPrevPage || isLoading}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border border-gray-200 transition-all",
                hasPrevPage && !isLoading ? "text-gray-700 hover:bg-gray-50" : "text-gray-300 cursor-not-allowed bg-gray-50"
              )}
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/>
              </svg>
              Prev
            </button>
            <button
              onClick={() => setOffset(offset + limit)}
              disabled={!hasNextPage || isLoading}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border border-gray-200 transition-all",
                hasNextPage && !isLoading ? "text-gray-700 hover:bg-gray-50" : "text-gray-300 cursor-not-allowed bg-gray-50"
              )}
            >
              Next
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/>
              </svg>
            </button>
          </div>
        </div>
      )}

    </div>
  );
}