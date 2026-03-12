// apps/client/app/dashboard/page.jsx
"use client";

import { useState }            from "react";
import Link                    from "next/link";
import { useJobStats }         from "@/hooks/useJobs";
import { useStatsSocket }      from "@/hooks/useSocket";
import { QueueMetrics }        from "@/components/QueueMetrics";
import { cn, formatNumber }    from "@/lib/utils";

const StatCard = ({ label, value, icon, color, href, isLoading }) => (
  <Link
    href={href}
    className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 hover:shadow-md hover:border-gray-300 transition-all"
  >
    <div className="flex items-center justify-between mb-3">
      <span className="text-2xl">{icon}</span>
      <span className={cn("text-xs font-medium px-2 py-0.5 rounded-full", color)}>{label}</span>
    </div>
    {isLoading
      ? <div className="h-8 w-20 rounded animate-shimmer" />
      : <p className="text-3xl font-bold text-gray-900">{formatNumber(value || 0)}</p>
    }
  </Link>
);

const ActionCard = ({ href, icon, label, description, color }) => (
  <Link
    href={href}
    className="flex items-center gap-4 p-4 bg-white rounded-xl border border-gray-200 hover:shadow-md hover:border-gray-300 transition-all"
  >
    <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0", color)}>
      {icon}
    </div>
    <div>
      <p className="text-sm font-semibold text-gray-900">{label}</p>
      <p className="text-xs text-gray-500">{description}</p>
    </div>
  </Link>
);

export default function DashboardPage() {
  const { stats: apiStats, isLoading } = useJobStats();
  const { stats: liveStats }           = useStatsSocket();
  const stats = liveStats || apiStats;

  const statCards = [
    { label: "Total",     value: stats?.total,     icon: "📋", color: "bg-gray-100 text-gray-600",     href: "/dashboard/jobs" },
    { label: "Waiting",   value: stats?.waiting,   icon: "⏳", color: "bg-yellow-100 text-yellow-700", href: "/dashboard/jobs?status=waiting" },
    { label: "Running",   value: stats?.active,    icon: "⚡", color: "bg-blue-100 text-blue-700",     href: "/dashboard/jobs?status=active" },
    { label: "Completed", value: stats?.completed, icon: "✅", color: "bg-green-100 text-green-700",   href: "/dashboard/jobs?status=completed" },
    { label: "Failed",    value: stats?.failed,    icon: "❌", color: "bg-red-100 text-red-700",       href: "/dashboard/jobs?status=failed" },
    { label: "Dead",      value: stats?.dead,      icon: "💀", color: "bg-gray-100 text-gray-600",     href: "/dashboard/jobs?status=dead" },
  ];

  const successRate = stats?.total > 0
    ? Math.round((stats.completed / stats.total) * 100)
    : 0;

  return (
    <div className="space-y-8 max-w-7xl mx-auto">

      <div>
        <h2 className="text-2xl font-bold text-gray-900">Overview</h2>
        <p className="text-sm text-gray-500 mt-1">Monitor and manage your background jobs</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {statCards.map((card) => (
          <StatCard key={card.label} {...card} isLoading={isLoading} />
        ))}
      </div>

      {stats?.total > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm font-semibold text-gray-700">Success Rate</p>
            <span className="text-sm font-bold text-green-600">{successRate}%</span>
          </div>
          <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 rounded-full transition-all duration-1000"
              style={{ width: `${successRate}%` }}
            />
          </div>
          <div className="flex justify-between mt-2">
            <span className="text-xs text-gray-400">{formatNumber(stats.completed)} completed</span>
            <span className="text-xs text-gray-400">{formatNumber(stats.total)} total</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <QueueMetrics stats={stats} isLoading={isLoading} />
        </div>
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-gray-700">Quick Actions</h3>
          <ActionCard href="/dashboard/jobs/new?type=email"  icon="📧" label="Send Email Job"    description="Queue an email to be sent"        color="bg-blue-50" />
          <ActionCard href="/dashboard/jobs/new?type=image"  icon="🖼️" label="Process Image"     description="Resize, convert or compress"      color="bg-purple-50" />
          <ActionCard href="/dashboard/jobs/new?type=report" icon="📊" label="Generate Report"   description="Export CSV or PDF report"         color="bg-green-50" />
          <ActionCard href="/dashboard/jobs"                 icon="⚙️" label="View All Jobs"     description="Browse and filter your jobs"      color="bg-gray-50" />
        </div>
      </div>

    </div>
  );
}