"use client";

/**
 * DailyCarbonRing — Animated circular progress ring showing today's CO₂ budget usage.
 * Uses SVG + Framer Motion for a smooth animated draw on mount.
 */

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Leaf } from "lucide-react";
import { DAILY_BUDGET_KG } from "@/lib/constants";

interface DailyCarbonRingProps {
  /** CO₂ saved today in kg (positive number) */
  savedToday: number;
  /** Total CO₂ daily budget in kg */
  budget?: number;
}

export default function DailyCarbonRing({
  savedToday,
  budget = DAILY_BUDGET_KG,
}: DailyCarbonRingProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Trigger animation after mount
    const t = setTimeout(() => setMounted(true), 100);
    return () => clearTimeout(t);
  }, []);

  const radius = 80;
  const strokeWidth = 10;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(savedToday / budget, 1);
  const dashOffset = circumference * (1 - (mounted ? pct : 0));

  const remaining = Math.max(budget - savedToday, 0);
  const percentLabel = Math.round(pct * 100);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="glass rounded-3xl p-8 flex flex-col items-center gap-6"
    >
      {/* Title */}
      <div className="text-center">
        <h2 className="text-sm font-semibold text-white/50 uppercase tracking-widest">
          Daily Carbon Budget
        </h2>
        <p className="text-xs text-white/30 mt-1">Target: {budget} kg CO₂/day</p>
      </div>

      {/* SVG Ring */}
      <div className="relative flex items-center justify-center">
        <svg
          width={200}
          height={200}
          viewBox="0 0 200 200"
          className="drop-shadow-[0_0_30px_rgba(34,197,94,0.3)]"
        >
          <defs>
            <linearGradient id="ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#22C55E" />
              <stop offset="100%" stopColor="#06B6D4" />
            </linearGradient>
          </defs>

          {/* Track */}
          <circle
            cx={100}
            cy={100}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            className="progress-ring-track"
          />

          {/* Animated fill */}
          <motion.circle
            cx={100}
            cy={100}
            r={radius}
            fill="none"
            stroke="url(#ring-gradient)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transformOrigin: "center", rotate: -90 }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 1.4, ease: "easeOut", delay: 0.3 }}
          />
        </svg>

        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.p
            className="text-4xl font-bold gradient-text text-glow-green"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
          >
            {savedToday.toFixed(1)}
          </motion.p>
          <p className="text-xs text-white/40">kg saved</p>
          <div className="mt-1 flex items-center gap-1">
            <Leaf className="w-3 h-3 text-neon-green" />
            <span className="text-xs font-semibold text-neon-green">
              {percentLabel}%
            </span>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="w-full flex justify-around text-center">
        <div>
          <p className="text-lg font-bold text-white">{remaining.toFixed(1)} kg</p>
          <p className="text-xs text-white/40">remaining budget</p>
        </div>
        <div className="w-px bg-white/10" />
        <div>
          <p className="text-lg font-bold text-electric-teal">{percentLabel}%</p>
          <p className="text-xs text-white/40">of daily goal</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-neon-green to-electric-teal"
          initial={{ width: 0 }}
          animate={{ width: `${percentLabel}%` }}
          transition={{ duration: 1.4, ease: "easeOut", delay: 0.5 }}
        />
      </div>
    </motion.div>
  );
}
