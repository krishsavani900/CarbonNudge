"use client";

/**
 * NudgeCard — The glowing quest card displaying an AI-generated mission.
 * Style: sci-fi quest card with neon border pulse, difficulty badge, action steps.
 */

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Leaf,
  Bike,
  Zap,
  Recycle,
  Droplets,
  Sun,
  Globe,
  Flame,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Sparkles,
} from "lucide-react";
import type { NudgeResponse } from "@/types";
import { acceptNudge } from "@/lib/api";
import { DIFFICULTY_META } from "@/lib/constants";

// Map ui_icon_identifier → Lucide component
const ICON_MAP: Record<string, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
  leaf: Leaf,
  bike: Bike,
  zap: Zap,
  recycle: Recycle,
  droplet: Droplets,
  sun: Sun,
  globe: Globe,
  flame: Flame,
};

interface NudgeCardProps {
  nudge: NudgeResponse;
  onAccepted?: (nudgeId: number, xpReward: number) => void;
}

export default function NudgeCard({ nudge, onAccepted }: NudgeCardProps) {
  const [expanded, setExpanded] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);

  const Icon = ICON_MAP[nudge.ui_icon_identifier] ?? Leaf;
  const diff = DIFFICULTY_META[nudge.difficulty] ?? DIFFICULTY_META.easy;

  const handleAccept = async () => {
    if (!nudge.nudge_id || accepted) return;
    setAccepting(true);
    try {
      await acceptNudge(nudge.nudge_id);
      setAccepted(true);
      onAccepted?.(nudge.nudge_id, nudge.xp_reward);
    } catch (e) {
      console.error("Failed to accept nudge:", e);
    } finally {
      setAccepting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="glass rounded-2xl overflow-hidden quest-card-glow border border-green-500/15 relative"
    >
      {/* Top accent line */}
      <div className="h-0.5 w-full bg-gradient-to-r from-neon-green via-electric-teal to-transparent" />

      {/* Background glow blob */}
      <div
        className="absolute top-0 right-0 w-48 h-48 rounded-full blur-[80px] opacity-10 pointer-events-none"
        style={{ background: diff.glow }}
      />

      <div className="p-6 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Icon orb */}
            <div className="relative flex-shrink-0">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center"
                style={{ background: `rgba(34,197,94,0.15)` }}
              >
                <Icon className="w-6 h-6 text-neon-green" strokeWidth={1.8} />
              </div>
            </div>

            <div>
              <h3 className="font-bold text-white leading-tight line-clamp-2">
                {nudge.mission_title}
              </h3>
              <div className="flex items-center gap-2 mt-1">
                <span className={`text-xs font-bold tracking-wider ${diff.color}`}>
                  ◆ {diff.label}
                </span>
                <span className="text-xs text-white/30">·</span>
                <span className="text-xs text-white/40">
                  {nudge.co2_savings_potential_kg.toFixed(1)} kg CO₂
                </span>
              </div>
            </div>
          </div>

          {/* XP badge */}
          <div className="flex-shrink-0 flex items-center gap-1 glass rounded-full px-3 py-1.5">
            <Sparkles className="w-3 h-3 text-yellow-400" />
            <span className="text-xs font-bold text-yellow-400">+{nudge.xp_reward} XP</span>
          </div>
        </div>

        {/* Nudge text */}
        <p className="text-sm text-white/65 leading-relaxed">
          {nudge.behavioral_nudge_text}
        </p>

        {/* Action steps — collapsible */}
        <div>
          <button
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-2 text-xs text-white/40 hover:text-white/70 transition-colors"
          >
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {expanded ? "Hide" : "Show"} action steps
          </button>

          <AnimatePresence>
            {expanded && (
              <motion.ol
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3 space-y-2 overflow-hidden"
              >
                {nudge.action_steps.map((step, i) => (
                  <motion.li
                    key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.08 }}
                    className="flex items-start gap-2.5"
                  >
                    <div className="w-5 h-5 rounded-full bg-neon-green/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-[10px] font-bold text-neon-green">{i + 1}</span>
                    </div>
                    <span className="text-sm text-white/60">{step}</span>
                  </motion.li>
                ))}
              </motion.ol>
            )}
          </AnimatePresence>
        </div>

        {/* Accept button */}
        <motion.button
          onClick={handleAccept}
          disabled={accepted || accepting}
          whileHover={!accepted ? { scale: 1.03 } : {}}
          whileTap={!accepted ? { scale: 0.97 } : {}}
          className={`w-full py-3 rounded-xl font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 ${
            accepted
              ? "bg-neon-green/20 text-neon-green border border-neon-green/30 cursor-default"
              : accepting
              ? "bg-white/5 text-white/40 cursor-wait"
              : "bg-gradient-to-r from-neon-green to-electric-teal text-white hover:shadow-[0_0_25px_rgba(34,197,94,0.4)] cursor-pointer"
          }`}
        >
          {accepted ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              Mission Accepted!
            </>
          ) : accepting ? (
            "Accepting..."
          ) : (
            <>
              <Zap className="w-4 h-4" />
              Accept Mission
            </>
          )}
        </motion.button>
      </div>
    </motion.div>
  );
}
