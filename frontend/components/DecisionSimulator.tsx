"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Brain, CheckCircle2, Loader2, Send, Sparkles } from "lucide-react";
import { getDecisionNudge, logActivity } from "@/lib/api";
import type { DecisionNudgeResponse } from "@/types";

interface DecisionSimulatorProps {
  onSwapAccepted?: () => void;
}

export default function DecisionSimulator({ onSwapAccepted }: DecisionSimulatorProps) {
  const [intent, setIntent] = useState("");
  const [nudge, setNudge] = useState<DecisionNudgeResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");

  const canSubmit = intent.trim().length >= 8 && !loading;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;

    setLoading(true);
    setAccepted(false);
    setError("");
    try {
      const result = await getDecisionNudge({ intent: intent.trim() });
      setNudge(result);
    } catch (err) {
      console.error("Decision nudge failed:", err);
      setError("Could not generate a nudge right now. Try a clearer planned action.");
    } finally {
      setLoading(false);
    }
  }

  async function handleAcceptSwap() {
    if (!nudge) return;

    setAccepting(true);
    setError("");
    try {
      await logActivity({
        description: nudge.suggested_swap,
        category: nudge.category,
        co2_impact_kg: -Math.abs(nudge.estimated_co2_saved_kg),
        notes: `Accepted proactive swap for: ${nudge.detected_choice}`,
      });
      setAccepted(true);
      onSwapAccepted?.();
    } catch (err) {
      console.error("Swap acceptance failed:", err);
      setError("The swap was suggested, but logging it failed.");
    } finally {
      setAccepting(false);
    }
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="mb-8 rounded-3xl border border-electric-teal/20 bg-electric-teal/10 p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-2xl">
          <div className="flex items-center gap-2 text-electric-teal">
            <Brain className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-widest">
              Decision Simulator
            </span>
          </div>
          <h2 className="mt-2 text-xl font-bold text-white">
            What are you planning to do?
          </h2>
        </div>
        {nudge && (
          <div className="rounded-full border border-neon-green/30 bg-neon-green/10 px-3 py-1 text-xs font-semibold text-neon-green">
            {nudge.estimated_co2_saved_kg.toFixed(1)} kg CO2 potential
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
        <input
          value={intent}
          onChange={(e) => setIntent(e.target.value)}
          minLength={8}
          maxLength={500}
          placeholder="e.g. I am ordering a beef burger for lunch."
          className="min-h-12 flex-1 rounded-2xl border border-white/10 bg-black/20 px-4 text-sm text-white outline-none transition-colors placeholder:text-white/30 focus:border-electric-teal/60"
        />
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-electric-teal to-neon-green px-5 text-sm font-bold text-white transition-opacity disabled:cursor-not-allowed disabled:opacity-40"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          Simulate
        </button>
      </form>

      {error && <p className="mt-3 text-sm text-red-300">{error}</p>}

      {nudge && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-4"
        >
          <div className="flex items-start gap-3">
            <div className="mt-0.5 rounded-xl bg-neon-green/15 p-2">
              <Sparkles className="h-5 w-5 text-neon-green" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-white/40">
                Suggested Swap
              </p>
              <p className="mt-1 font-semibold text-white">{nudge.suggested_swap}</p>
              <p className="mt-2 text-sm leading-6 text-white/65">{nudge.nudge_text}</p>
              <button
                type="button"
                onClick={handleAcceptSwap}
                disabled={accepting || accepted}
                className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-neon-green px-4 text-sm font-bold text-[#06140c] transition-opacity disabled:opacity-70"
              >
                {accepted ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : accepting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {accepted ? "Swap logged" : nudge.accept_button_label}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </motion.section>
  );
}
