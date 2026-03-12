
"use client";

import useSWR, { mutate } from "swr";
import { useCallback, useState } from "react";
import { jobsAPI }               from "@/lib/api";

// ─── SWR Fetchers ────────────────────────────────────────────────
const fetchJobs    = (params) => jobsAPI.getAll(params);
const fetchJob     = (id)     => jobsAPI.getById(id);
const fetchStats   = ()       => jobsAPI.getStats();

// ─── SWR Config ──────────────────────────────────────────────────
const DEFAULT_CONFIG = {
  revalidateOnFocus:      true,
  revalidateOnReconnect:  true,
  dedupingInterval:       2000,  // dedupe requests within 2s
  errorRetryCount:        3,
  errorRetryInterval:     5000,
};

// ─── useJobs — job list with filters ────────────────────────────
export const useJobs = (filters = {}) => {
  const { status, type, limit = 20, offset = 0 } = filters;

  // Build a stable SWR key from filters
  const key = JSON.stringify({ endpoint: "/jobs", status, type, limit, offset });

  const { data, error, isLoading, isValidating } = useSWR(
    key,
    () => fetchJobs({ status, type, limit, offset }),
    {
      ...DEFAULT_CONFIG,
      refreshInterval: 10000, // auto-refresh every 10s
    }
  );

  const refresh = useCallback(() => mutate(key), [key]);

  return {
    jobs:         data?.jobs || [],
    error:        error?.message,
    isLoading,
    isValidating,
    refresh,
  };
};

// ─── useJob — single job detail ──────────────────────────────────
export const useJob = (id) => {
  const key = id ? `/jobs/${id}` : null; // null key = don't fetch

  const { data, error, isLoading, mutate: revalidate } = useSWR(
    key,
    () => fetchJob(id),
    {
      ...DEFAULT_CONFIG,
      refreshInterval: 5000, // refresh faster on detail page
    }
  );

  const refresh = useCallback(() => revalidate(), [revalidate]);

  return {
    job:      data?.job || null,
    error:    error?.message,
    isLoading,
    refresh,
  };
};

// ─── useJobStats — dashboard stat cards ─────────────────────────
export const useJobStats = () => {
  const { data, error, isLoading, mutate: revalidate } = useSWR(
    "/jobs/stats",
    fetchStats,
    {
      ...DEFAULT_CONFIG,
      refreshInterval: 8000,
    }
  );

  const refresh = useCallback(() => revalidate(), [revalidate]);

  return {
    stats:    data?.stats || null,
    error:    error?.message,
    isLoading,
    refresh,
  };
};

// ─── useCreateJob ────────────────────────────────────────────────
export const useCreateJob = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error,     setError]     = useState(null);

  const createJob = useCallback(async (data) => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await jobsAPI.create(data);

      // Invalidate job list and stats caches immediately
      await Promise.all([
        mutate((key) => key.includes('"endpoint":"/jobs"')),
        mutate("/jobs/stats"),
      ]);

      return { success: true, job: result.job };
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { createJob, isLoading, error };
};

// ─── useRetryJob ─────────────────────────────────────────────────
export const useRetryJob = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error,     setError]     = useState(null);

  const retryJob = useCallback(async (id) => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await jobsAPI.retry(id);

      // Invalidate this job + list + stats
      await Promise.all([
        mutate(`/jobs/${id}`),
        mutate((key) => key.includes('"endpoint":"/jobs"')),
        mutate("/jobs/stats"),
      ]);

      return { success: true, job: result.job };
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { retryJob, isLoading, error };
};

// ─── useDeleteJob ────────────────────────────────────────────────
export const useDeleteJob = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error,     setError]     = useState(null);

  const deleteJob = useCallback(async (id) => {
    setIsLoading(true);
    setError(null);

    try {
      await jobsAPI.delete(id);

      // Invalidate job list + stats
      await Promise.all([
        mutate((key) => key.includes('"endpoint":"/jobs"')),
        mutate("/jobs/stats"),
      ]);

      return { success: true };
    } catch (err) {
      setError(err.message);
      return { success: false, error: err.message };
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { deleteJob, isLoading, error };
};

// ─── Global Cache Invalidation ───────────────────────────────────
// Call this from WebSocket handlers to sync SWR with live updates
export const invalidateJobCache = (jobId) => {
  if (jobId) mutate(`/jobs/${jobId}`);
  mutate((key) => key.includes('"endpoint":"/jobs"'));
  mutate("/jobs/stats");
};