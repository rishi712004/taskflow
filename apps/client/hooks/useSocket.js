// apps/client/hooks/useSocket.js
"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { io }                                        from "socket.io-client";
import { getStoredUser }                             from "@/lib/api";

// ─── Connection States ───────────────────────────────────────────
export const SOCKET_STATUS = {
  CONNECTING:    "connecting",
  CONNECTED:     "connected",
  DISCONNECTED:  "disconnected",
  ERROR:         "error",
};

// ─── Singleton Socket Instance ───────────────────────────────────
// Shared across all hook calls — prevents multiple connections
let socketInstance = null;

const getSocket = () => {
  if (!socketInstance) {
    socketInstance = io(
      process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:5000",
      {
        autoConnect:        false,  // we control when to connect
        reconnection:       true,
        reconnectionAttempts: 10,
        reconnectionDelay:  1000,
        reconnectionDelayMax: 5000,
        timeout:            10000,
      }
    );
  }
  return socketInstance;
};

// ─── Main Hook ───────────────────────────────────────────────────
export const useSocket = () => {
  const [status,   setStatus]   = useState(SOCKET_STATUS.DISCONNECTED);
  const [dlqAlert, setDlqAlert] = useState(null);
  const socketRef               = useRef(null);

  useEffect(() => {
    const socket = getSocket();
    socketRef.current = socket;

    const user = getStoredUser();
    if (!user) return; // not logged in — don't connect

    // ─── Connect ───────────────────────────────────────────────
    setStatus(SOCKET_STATUS.CONNECTING);
    socket.connect();

    // ─── Core Events ──────────────────────────────────────────
    socket.on("connect", () => {
      setStatus(SOCKET_STATUS.CONNECTED);
      // Authenticate immediately after connecting
      socket.emit("authenticate", { userId: user.id });
    });

    socket.on("disconnect", (reason) => {
      setStatus(SOCKET_STATUS.DISCONNECTED);
      console.warn("Socket disconnected:", reason);
    });

    socket.on("connect_error", (err) => {
      setStatus(SOCKET_STATUS.ERROR);
      console.error("Socket connection error:", err.message);
    });

    socket.on("reconnect", (attempt) => {
      setStatus(SOCKET_STATUS.CONNECTED);
      console.log(`Socket reconnected after ${attempt} attempts`);
      // Re-authenticate after reconnect
      socket.emit("authenticate", { userId: user.id });
    });

    socket.on("reconnect_attempt", () => {
      setStatus(SOCKET_STATUS.CONNECTING);
    });

    // ─── DLQ Alerts ───────────────────────────────────────────
    socket.on("dlq:alert", (data) => {
      setDlqAlert(data);
      // Auto-clear alert after 8 seconds
      setTimeout(() => setDlqAlert(null), 8000);
    });

    // ─── Heartbeat ────────────────────────────────────────────
    const heartbeat = setInterval(() => {
      if (socket.connected) socket.emit("ping");
    }, 30000);

    return () => {
      clearInterval(heartbeat);
      socket.off("connect");
      socket.off("disconnect");
      socket.off("connect_error");
      socket.off("reconnect");
      socket.off("reconnect_attempt");
      socket.off("dlq:alert");
      socket.disconnect();
      socketInstance = null;
    };
  }, []);

  return {
    socket:     socketRef.current,
    status,
    isConnected: status === SOCKET_STATUS.CONNECTED,
    dlqAlert,
    clearDlqAlert: () => setDlqAlert(null),
  };
};

// ─── Job Subscription Hook ───────────────────────────────────────
// Use on job detail page to get live updates for a single job
export const useJobSocket = (jobId) => {
  const { socket, isConnected } = useSocket();
  const [jobUpdate, setJobUpdate] = useState(null);

  useEffect(() => {
    if (!socket || !isConnected || !jobId) return;

    // Subscribe to this job's room
    socket.emit("job:subscribe", { jobId });

    socket.on("job:update", (data) => {
      if (data.queueJobId === jobId) {
        setJobUpdate(data);
      }
    });

    return () => {
      socket.emit("job:unsubscribe", { jobId });
      socket.off("job:update");
    };
  }, [socket, isConnected, jobId]);

  return { jobUpdate };
};

// ─── Stats Hook ──────────────────────────────────────────────────
// Use on dashboard to get live stats updates
export const useStatsSocket = () => {
  const { socket, isConnected } = useSocket();
  const [stats,    setStats]    = useState(null);
  const [dlqStats, setDlqStats] = useState(null);

  useEffect(() => {
    if (!socket || !isConnected) return;

    socket.on("stats:initial", ({ jobStats, dlqStats }) => {
      setStats(jobStats);
      setDlqStats(dlqStats);
    });

    socket.on("stats:update", ({ jobStats, dlqStats }) => {
      setStats(jobStats);
      setDlqStats(dlqStats);
    });

    return () => {
      socket.off("stats:initial");
      socket.off("stats:update");
    };
  }, [socket, isConnected]);

  const refresh = useCallback(() => {
    const user = getStoredUser();
    if (socket && isConnected && user) {
      socket.emit("stats:refresh", { userId: user.id });
    }
  }, [socket, isConnected]);

  return { stats, dlqStats, refresh };
};