"use client";

/**
 * ActivityFeed — scrollable list of recent logged activities.
 */

import { motion } from "framer-motion";
import { Clock } from "lucide-react";
import type { ActivityEntry } from "@/types";
import { CATEGORIES } from "@/lib/constants";

interface ActivityFeedProps {
  activities: ActivityEntry[];
}

function getCategoryMeta(category: string) {
  return CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];
}

function formatTime(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  return `${diffDays}d ago`;
}

export default function ActivityFeed({ activities }: ActivityFeedProps) {
  if (activities.length === 0) {
    return (
      <div className="glass rounded-2xl p-6 text-center space-y-2">
        <p className="text-2xl">🌱</p>
        <p className="text-sm text-white/40">No activities logged yet.</p>
        <p className="text-xs text-white/25">
          Tap the + button to log your first eco-action!
        </p>
      </div>
    );
  }

  return (
    <div className="glass rounded-2xl overflow-hidden">
      <div className="p-4 border-b border-white/8 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white/50 uppercase tracking-widest">
          Recent Activity
        </h3>
        <Clock className="w-4 h-4 text-white/30" />
      </div>

      <div className="divide-y divide-white/5 max-h-72 overflow-y-auto">
        {activities.map((act, i) => {
          const cat = getCategoryMeta(act.category);
          const saved = act.co2_impact_kg < 0;
          return (
            <motion.div
              key={act.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center gap-3 p-4 hover:bg-white/3 transition-colors"
            >
              <span className="text-xl flex-shrink-0">{cat.emoji}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate">{act.description}</p>
                <p className="text-xs text-white/35 mt-0.5">
                  {formatTime(act.timestamp)} · +{act.xp_earned} XP
                </p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className={`text-sm font-bold ${saved ? "text-neon-green" : "text-red-400"}`}>
                  {saved ? "-" : "+"}{Math.abs(act.co2_impact_kg).toFixed(1)} kg
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
