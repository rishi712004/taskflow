
"use client";

import { useState }       from "react";
import { useRetryJob }    from "@/hooks/useJobs";
import { cn }             from "@/lib/utils";

// ─── Retry States ─────────────────────────────────────────────────
const RETRY_STATE = {
  IDLE:    "idle",
  LOADING: "loading",
  SUCCESS: "success",
  ERROR:   "error",
};

// ─── Retry Button ─────────────────────────────────────────────────
// variant: "button" | "icon" | "banner"
export const RetryButton = ({
  jobId,
  jobStatus,
  variant   = "button",
  onSuccess,
  className,
}) => {
  const { retryJob }              = useRetryJob();
  const [state,    setState]      = useState(RETRY_STATE.IDLE);
  const [errorMsg, setErrorMsg]   = useState(null);

  // Only failed or dead jobs can be retried
  const canRetry = ["failed", "dead"].includes(jobStatus);

  if (!canRetry) return null;

  // ── Handle Retry ──────────────────────────────────────────────
  const handleRetry = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    setState(RETRY_STATE.LOADING);
    setErrorMsg(null);

    const result = await retryJob(jobId);

    if (result.success) {
      setState(RETRY_STATE.SUCCESS);
      if (onSuccess) onSuccess(result.job);
      // Reset to idle after 2s
      setTimeout(() => setState(RETRY_STATE.IDLE), 2000);
    } else {
      setState(RETRY_STATE.ERROR);
      setErrorMsg(result.error || "Retry failed");
      setTimeout(() => setState(RETRY_STATE.IDLE), 3000);
    }
  };

  // ── Icon variant — compact, for table rows ────────────────────
  if (variant === "icon") {
    return (
      <button
        onClick={handleRetry}
        disabled={state === RETRY_STATE.LOADING}
        title="Retry job"
        className={cn(
          "p-1.5 rounded-lg transition-all",
          state === RETRY_STATE.SUCCESS
            ? "text-green-600 bg-green-50"
            : state === RETRY_STATE.ERROR
            ? "text-red-500 bg-red-50"
            : "text-gray-400 hover:text-blue-600 hover:bg-blue-50",
          state === RETRY_STATE.LOADING && "cursor-not-allowed opacity-70",
          className
        )}
      >
        {state === RETRY_STATE.LOADING ? (
          <svg className="animate-spin h-3.5 w-3.5" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
          </svg>
        ) : state === RETRY_STATE.SUCCESS ? (
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/>
          </svg>
        ) : state === RETRY_STATE.ERROR ? (
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        ) : (
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
          </svg>
        )}
      </button>
    );
  }

  // ── Banner variant — full width, for job detail page ──────────
  if (variant === "banner") {
    return (
      <div className={cn(
        "rounded-xl border p-4 animate-fade-in",
        jobStatus === "dead"
          ? "bg-gray-50 border-gray-200"
          : "bg-red-50 border-red-200",
        className
      )}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="text-2xl flex-shrink-0">
              {jobStatus === "dead" ? "💀" : "❌"}
            </span>
            <div>
              <p className={cn(
                "text-sm font-semibold",
                jobStatus === "dead" ? "text-gray-800" : "text-red-800"
              )}>
                {jobStatus === "dead"
                  ? "Job moved to Dead Letter Queue"
                  : "Job failed — retry available"}
              </p>
              <p className={cn(
                "text-xs mt-0.5",
                jobStatus === "dead" ? "text-gray-500" : "text-red-500"
              )}>
                {jobStatus === "dead"
                  ? "This job exhausted all retry attempts"
                  : "Click retry to queue this job again"}
              </p>

              {/* Error message */}
              {errorMsg && state === RETRY_STATE.ERROR && (
                <p className="text-xs text-red-600 mt-2 font-medium animate-fade-in">
                  ⚠️ {errorMsg}
                </p>
              )}

              {/* Success message */}
              {state === RETRY_STATE.SUCCESS && (
                <p className="text-xs text-green-600 mt-2 font-medium animate-fade-in">
                  ✅ Job queued for retry successfully
                </p>
              )}
            </div>
          </div>

          {/* Retry button */}
          <button
            onClick={handleRetry}
            disabled={state === RETRY_STATE.LOADING || state === RETRY_STATE.SUCCESS}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold",
              "transition-all active:scale-[0.98] flex-shrink-0",
              state === RETRY_STATE.SUCCESS
                ? "bg-green-600 text-white cursor-default"
                : state === RETRY_STATE.LOADING
                ? "bg-blue-400 text-white cursor-not-allowed opacity-80"
                : "bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
            )}
          >
            {state === RETRY_STATE.LOADING ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
                Retrying...
              </>
            ) : state === RETRY_STATE.SUCCESS ? (
              <>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/>
                </svg>
                Queued!
              </>
            ) : (
              <>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
                </svg>
                Retry Job
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  // ── Button variant (default) ──────────────────────────────────
  return (
    <div className="flex flex-col items-start gap-1">
      <button
        onClick={handleRetry}
        disabled={state === RETRY_STATE.LOADING || state === RETRY_STATE.SUCCESS}
        className={cn(
          "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold",
          "transition-all active:scale-[0.98]",
          state === RETRY_STATE.SUCCESS
            ? "bg-green-100 text-green-700 border border-green-200 cursor-default"
            : state === RETRY_STATE.ERROR
            ? "bg-red-100 text-red-700 border border-red-200"
            : state === RETRY_STATE.LOADING
            ? "bg-blue-100 text-blue-700 border border-blue-200 cursor-not-allowed opacity-80"
            : "bg-white text-gray-700 border border-gray-300 hover:border-blue-400 hover:text-blue-700 hover:bg-blue-50 shadow-sm",
          className
        )}
      >
        {state === RETRY_STATE.LOADING ? (
          <>
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
            </svg>
            Retrying...
          </>
        ) : state === RETRY_STATE.SUCCESS ? (
          <>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/>
            </svg>
            Queued!
          </>
        ) : state === RETRY_STATE.ERROR ? (
          <>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/>
            </svg>
            Failed — Try Again
          </>
        ) : (
          <>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/>
            </svg>
            Retry Job
          </>
        )}
      </button>

      {/* Inline error */}
      {state === RETRY_STATE.ERROR && errorMsg && (
        <p className="text-xs text-red-600 animate-fade-in">⚠️ {errorMsg}</p>
      )}
    </div>
  );
};

export default RetryButton;