"use client";

/**
 * ImpactChart — 7-day CO₂ savings area chart using Recharts.
 * Neon green line with a fade gradient fill.
 */

import { motion } from "framer-motion";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import type { WeeklyStat } from "@/types";
import { TrendingUp } from "lucide-react";

interface ImpactChartProps {
  data: WeeklyStat[];
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number }>;
  label?: string;
}

function CustomTooltip({ active, payload, label }: CustomTooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass-strong rounded-xl px-4 py-3 border border-neon-green/20">
      <p className="text-xs text-white/50 mb-1">{label}</p>
      <p className="text-lg font-bold text-neon-green">
        {payload[0].value?.toFixed(2)} kg
      </p>
      <p className="text-xs text-white/40">CO₂ saved</p>
    </div>
  );
}

export default function ImpactChart({ data }: ImpactChartProps) {
  const total = data.reduce((sum, d) => sum + d.co2_saved_kg, 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.3 }}
      className="glass rounded-2xl p-6 space-y-5"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-white/50 uppercase tracking-widest">
            7-Day Impact
          </h2>
          <p className="text-2xl font-bold gradient-text mt-1">
            {total.toFixed(2)} kg saved
          </p>
        </div>
        <div className="w-10 h-10 rounded-xl bg-neon-green/10 flex items-center justify-center">
          <TrendingUp className="w-5 h-5 text-neon-green" />
        </div>
      </div>

      {/* Chart */}
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="co2Gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22C55E" stopOpacity={0.35} />
                <stop offset="90%" stopColor="#22C55E" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(255,255,255,0.05)"
              vertical={false}
            />
            <XAxis
              dataKey="label"
              tick={{ fill: "rgba(255,255,255,0.35)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "rgba(255,255,255,0.35)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} cursor={false} />
            <Area
              type="monotone"
              dataKey="co2_saved_kg"
              stroke="#22C55E"
              strokeWidth={2.5}
              fill="url(#co2Gradient)"
              dot={{ fill: "#22C55E", strokeWidth: 0, r: 3 }}
              activeDot={{ fill: "#22C55E", r: 5, strokeWidth: 2, stroke: "rgba(34,197,94,0.4)" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}
