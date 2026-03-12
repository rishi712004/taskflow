
"use client";

import { useEffect, useState }  from "react";
import { useRouter, usePathname } from "next/navigation";
import Link                      from "next/link";
import { authAPI, clearAuth, getStoredUser } from "@/lib/api";
import { useSocket }             from "@/hooks/useSocket";
import { cn }                    from "@/lib/utils";

// ─── Nav Items ───────────────────────────────────────────────────
const navItems = [
  { href: "/dashboard",          label: "Overview",   icon: "📊" },
  { href: "/dashboard/jobs",     label: "Jobs",       icon: "⚙️" },
  { href: "/dashboard/jobs/new", label: "New Job",    icon: "➕" },
];


export default function DashboardLayout({ children }) {
  const router   = useRouter();
  const pathname = usePathname();

  const [user,          setUser]          = useState(null);
  const [isLoggingOut,  setIsLoggingOut]  = useState(false);
  const [sidebarOpen,   setSidebarOpen]   = useState(false);

  const { isConnected, status, dlqAlert, clearDlqAlert } = useSocket();

  // ─── Auth Guard ────────────────────────────────────────────────
  useEffect(() => {
    const stored = getStoredUser();
    if (!stored) {
      router.replace("/login");
      return;
    }
    setUser(stored);
  }, [router]);

  // ─── Logout ────────────────────────────────────────────────────
  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await authAPI.logout();
    } catch {
      // Logout locally even if API fails
    } finally {
      clearAuth();
      router.replace("/login");
    }
  };

  if (!user) return null; // prevent flash before redirect

  return (
    <div className="min-h-screen bg-gray-50 flex">

      {/* ── Sidebar ─────────────────────────────────────────────── */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-gray-900 text-white",
        "flex flex-col transition-transform duration-300",
        "lg:translate-x-0 lg:static lg:flex",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>

        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-800">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow">
            <span className="text-sm">⚡</span>
          </div>
          <span className="font-bold text-lg tracking-tight">TaskFlow</span>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map(({ href, label, icon }) => {
            const isActive = pathname === href ||
              (href !== "/dashboard" && pathname.startsWith(href));

            return (
              <Link
                key={href}
                href={href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                  isActive
                    ? "bg-blue-600 text-white shadow"
                    : "text-gray-400 hover:bg-gray-800 hover:text-white"
                )}
              >
                <span className="text-base">{icon}</span>
                {label}
              </Link>
            );
          })}
        </nav>

        {/* Socket Status */}
        <div className="px-4 py-3 border-t border-gray-800">
          <div className="flex items-center gap-2">
            <div className={cn(
              "w-2 h-2 rounded-full",
              isConnected  ? "bg-green-400 animate-pulse" :
              status === "connecting" ? "bg-yellow-400 animate-pulse" :
              "bg-red-400"
            )} />
            <span className="text-xs text-gray-400">
              {isConnected        ? "Live updates on"   :
               status === "connecting" ? "Connecting..."     :
               "Disconnected"}
            </span>
          </div>
        </div>

        {/* User + Logout */}
        <div className="px-4 py-4 border-t border-gray-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
                <span className="text-xs font-bold text-white">
                  {user.name?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">{user.name}</p>
                <p className="text-xs text-gray-400 truncate">{user.email}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="ml-2 p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-all flex-shrink-0"
              title="Logout"
            >
              {isLoggingOut ? (
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/>
                </svg>
              ) : (
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* ── Mobile Overlay ───────────────────────────────────────── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ── Main Content ─────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-gray-200 px-4 lg:px-8 py-4">
          <div className="flex items-center justify-between">

            {/* Mobile menu button */}
            <button
              className="lg:hidden p-2 rounded-lg text-gray-500 hover:bg-gray-100"
              onClick={() => setSidebarOpen(true)}
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* Page title from pathname */}
            <h1 className="text-base font-semibold text-gray-900 hidden lg:block">
              {pathname === "/dashboard"              ? "Overview"    :
               pathname === "/dashboard/jobs"         ? "All Jobs"    :
               pathname === "/dashboard/jobs/new"     ? "New Job"     :
               pathname.startsWith("/dashboard/jobs") ? "Job Detail"  :
               "Dashboard"}
            </h1>

            {/* Right side */}
            <div className="flex items-center gap-3 ml-auto">
              {/* Role badge */}
              {user.role === "admin" && (
                <span className="hidden sm:inline-flex px-2 py-0.5 bg-purple-100 text-purple-700 text-xs font-medium rounded-full">
                  Admin
                </span>
              )}
              {/* New Job CTA */}
              <Link
                href="/dashboard/jobs/new"
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-all active:scale-[0.98]"
              >
                <span>+</span>
                <span className="hidden sm:inline">New Job</span>
              </Link>
            </div>
          </div>
        </header>

        {/* DLQ Alert Banner */}
        {dlqAlert && (
          <div className="mx-4 lg:mx-8 mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between animate-fade-in">
            <div className="flex items-center gap-2">
              <span className="text-red-500">💀</span>
              <div>
                <p className="text-sm font-medium text-red-800">
                  Job moved to Dead Letter Queue
                </p>
                <p className="text-xs text-red-600">
                  Type: {dlqAlert.type} · Attempts: {dlqAlert.attempts} · {dlqAlert.error}
                </p>
              </div>
            </div>
            <button
              onClick={clearDlqAlert}
              className="ml-4 text-red-400 hover:text-red-600 transition-colors flex-shrink-0"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-8 animate-fade-in">
          {children}
        </main>

      </div>
    </div>
  );
}