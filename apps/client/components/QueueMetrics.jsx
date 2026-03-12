
"use client";

import {
  BarChart, Bar,
  PieChart, Pie, Cell,
  ResponsiveContainer,
  XAxis, YAxis, Tooltip,
  Legend, CartesianGrid,
} from "recharts";
import { formatNumber, cn } from "@/lib/utils";

// ─── Colors ──────────────────────────────────────────────────────
const STATUS_COLORS = {
  waiting:   "#FBBF24",  // yellow
  active:    "#3B82F6",  // blue
  completed: "#22C55E",  // green
  failed:    "#EF4444",  // red
  dead:      "#9CA3AF",  // gray
};

// ─── Custom Tooltip ───────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-sm">
      {label && <p className="font-semibold text-gray-800 mb-1">{label}</p>}
      {payload.map((entry) => (
        <div key={entry.name} className="flex items-center gap-2">
          <div
            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-gray-600 capitalize">{entry.name}:</span>
          <span className="font-semibold text-gray-900">{formatNumber(entry.value)}</span>
        </div>
      ))}
    </div>
  );
};

// ─── Custom Pie Label ─────────────────────────────────────────────
const PieLabel = ({ cx, cy, midAngle, outerRadius, percent }) => {
  if (percent < 0.05) return null; // hide labels for tiny slices
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 24;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);
  return (
    <text
      x={x} y={y}
      textAnchor={x > cx ? "start" : "end"}
      dominantBaseline="central"
      className="text-xs fill-gray-600"
      fontSize={11}
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
};

// ─── QueueMetrics Component ───────────────────────────────────────
export const QueueMetrics = ({ stats }) => {
  if (!stats) return null;

  // ── Bar Chart Data ─────────────────────────────────────────────
  const barData = [
    { name: "Waiting",   value: Number(stats.waiting   || 0), fill: STATUS_COLORS.waiting   },
    { name: "Active",    value: Number(stats.active    || 0), fill: STATUS_COLORS.active    },
    { name: "Completed", value: Number(stats.completed || 0), fill: STATUS_COLORS.completed },
    { name: "Failed",    value: Number(stats.failed    || 0), fill: STATUS_COLORS.failed    },
    { name: "Dead",      value: Number(stats.dead      || 0), fill: STATUS_COLORS.dead      },
  ];

  // ── Pie Chart Data — only non-zero slices ──────────────────────
  const pieData = barData.filter((d) => d.value > 0);

  const total = barData.reduce((sum, d) => sum + d.value, 0);

  // ── Empty State ────────────────────────────────────────────────
  if (total === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-48 text-center">
        <span className="text-4xl mb-3">📭</span>
        <p className="text-sm font-medium text-gray-600">No jobs yet</p>
        <p className="text-xs text-gray-400 mt-1">Create your first job to see metrics here</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">

      {/* ── Summary Pills ─────────────────────────────────────── */}
      <div className="flex flex-wrap gap-2">
        {barData.map(({ name, value, fill }) => (
          <div
            key={name}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-50 border border-gray-200 text-xs font-medium text-gray-700"
          >
            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: fill }} />
            {name}: <span className="font-bold text-gray-900">{formatNumber(value)}</span>
          </div>
        ))}
      </div>

      {/* ── Charts Grid ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        {/* Bar Chart */}
        <div>
          <p className="text-xs font-medium text-gray-500 mb-3 uppercase tracking-wide">
            Jobs by Status
          </p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={barData} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "#9CA3AF" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: "#9CA3AF" }}
                axisLine={false}
                tickLine={false}
                allowDecimals={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "#F9FAFB" }} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {barData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Pie Chart */}
        <div>
          <p className="text-xs font-medium text-gray-500 mb-3 uppercase tracking-wide">
            Distribution
          </p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={72}
                innerRadius={40}
                paddingAngle={3}
                labelLine={false}
                label={<PieLabel />}
              >
                {pieData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>

          {/* Donut center label */}
          <div className="flex justify-center -mt-2">
            <div className="text-center">
              <p className="text-xs text-gray-400">Total</p>
              <p className="text-lg font-bold text-gray-900">{formatNumber(total)}</p>
            </div>
          </div>
        </div>

      </div>

      {/* ── Progress Bars per Status ──────────────────────────── */}
      <div className="space-y-3">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Breakdown</p>
        {barData.map(({ name, value, fill }) => {
          const pct = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
          return (
            <div key={name} className="flex items-center gap-3">
              <div className="w-20 text-xs text-gray-500 text-right flex-shrink-0">{name}</div>
              <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${pct}%`, backgroundColor: fill }}
                />
              </div>
              <div className="w-16 text-xs text-gray-500 flex-shrink-0">
                <span className="font-semibold text-gray-900">{formatNumber(value)}</span>
                <span className="ml-1 text-gray-400">({pct}%)</span>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};

export default QueueMetrics;