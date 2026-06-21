"use client";

/**
 * StatCard — a glassmorphism card showing a single metric (XP, CO₂ saved, streak, etc.)
 */

import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  iconColor?: string;
  glowColor?: string;
  delay?: number;
}

export default function StatCard({
  label,
  value,
  subtitle,
  icon: Icon,
  iconColor = "text-neon-green",
  glowColor = "#22C55E",
  delay = 0,
}: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay, ease: "easeOut" }}
      className="glass rounded-2xl p-5 flex flex-col gap-3 hover:scale-[1.02] transition-transform duration-200"
      style={{
        boxShadow: `0 0 0 0 ${glowColor}00`,
      }}
      whileHover={{
        boxShadow: `0 0 30px ${glowColor}25`,
      }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-white/50 uppercase tracking-widest">
          {label}
        </span>
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: `${glowColor}22` }}
        >
          <Icon className={`w-4 h-4 ${iconColor}`} strokeWidth={2} />
        </div>
      </div>

      <div>
        <p className="text-2xl font-bold text-white">{value}</p>
        {subtitle && (
          <p className="text-xs text-white/40 mt-1">{subtitle}</p>
        )}
      </div>
    </motion.div>
  );
}
