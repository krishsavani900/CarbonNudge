"use client";

/**
 * ActivityLogger — floating bottom bar + modal form for logging eco activities.
 * Four category cards + a description input. Posts to FastAPI on submit.
 */

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Send, Loader2 } from "lucide-react";
import type { ActivityCategory } from "@/types";
import { logActivity, generateNudge } from "@/lib/api";
import { CATEGORIES } from "@/lib/constants";
import type { NudgeResponse } from "@/types";

interface ActivityLoggerProps {
  onActivityLogged?: (nudge: NudgeResponse) => void;
}

export default function ActivityLogger({ onActivityLogged }: ActivityLoggerProps) {
  const [open, setOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<ActivityCategory | null>(null);
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const selectedMeta = CATEGORIES.find((c) => c.id === selectedCategory);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategory || !description.trim()) return;

    setLoading(true);
    try {
      const co2 = selectedMeta?.defaultCO2 ?? -1.0;

      // 1. Log the activity
      await logActivity({
        description: description.trim(),
        category: selectedCategory,
        co2_impact_kg: co2,
        notes: notes.trim() || undefined,
      });

      // 2. Immediately generate a nudge for this activity
      const nudge = await generateNudge({
        activity_description: description.trim(),
        category: selectedCategory,
      });

      setSuccess(true);
      onActivityLogged?.(nudge);

      // Reset after short delay
      setTimeout(() => {
        setSuccess(false);
        setOpen(false);
        setSelectedCategory(null);
        setDescription("");
        setNotes("");
      }, 1500);
    } catch (err) {
      console.error("Failed to log activity:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* FAB */}
      <div className="fixed bottom-8 right-8 z-40">
        {/* Ripple rings */}
        {!open && (
          <>
            <div className="absolute inset-0 rounded-full bg-neon-green/30 fab-ring" />
            <div
              className="absolute inset-0 rounded-full bg-neon-green/20 fab-ring"
              style={{ animationDelay: "0.6s" }}
            />
          </>
        )}
        <motion.button
          onClick={() => setOpen((v) => !v)}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.95 }}
          className="relative w-14 h-14 rounded-full bg-gradient-to-br from-neon-green to-electric-teal flex items-center justify-center shadow-[0_0_30px_rgba(34,197,94,0.5)] cursor-pointer"
          aria-label={open ? "Close activity logger" : "Log new activity"}
        >
          <motion.div
            animate={{ rotate: open ? 45 : 0 }}
            transition={{ duration: 0.2 }}
          >
            {open ? <X className="w-6 h-6 text-white" /> : <Plus className="w-6 h-6 text-white" />}
          </motion.div>
        </motion.button>
      </div>

      {/* Modal backdrop + drawer */}
      <AnimatePresence>
        {open && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm"
              onClick={() => setOpen(false)}
            />

            {/* Modal */}
            <motion.div
              initial={{ opacity: 0, y: 60, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 60, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 300, damping: 28 }}
              className="fixed bottom-28 right-8 z-40 w-[min(460px,calc(100vw-2rem))] glass-strong rounded-3xl overflow-hidden shadow-2xl border border-white/10"
            >
              {/* Top bar */}
              <div className="h-0.5 w-full bg-gradient-to-r from-neon-green via-electric-teal to-transparent" />

              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-lg gradient-text">Log Eco-Action</h2>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="w-8 h-8 rounded-full glass flex items-center justify-center text-white/50 hover:text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Category grid */}
                <div>
                  <p className="text-xs font-semibold text-white/40 uppercase tracking-widest mb-3">
                    Category
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {CATEGORIES.map((cat) => (
                      <motion.button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        className={`relative p-3 rounded-xl text-left transition-all border ${
                          selectedCategory === cat.id
                            ? "border-neon-green/60 bg-neon-green/10"
                            : "border-white/8 glass hover:border-white/20"
                        }`}
                      >
                        <span className="text-2xl block mb-1">{cat.emoji}</span>
                        <p className="text-xs font-semibold text-white">{cat.label}</p>
                        <p className="text-[10px] text-white/40 leading-tight mt-0.5">
                          {cat.description}
                        </p>
                        {selectedCategory === cat.id && (
                          <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-neon-green" />
                        )}
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Description */}
                <div>
                  <p className="text-xs font-semibold text-white/40 uppercase tracking-widest mb-2">
                    What did you do?
                  </p>
                  <textarea
                    id="activity-description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Cycled to work instead of driving (8 km)"
                    rows={2}
                    maxLength={500}
                    required
                    className="w-full glass rounded-xl px-4 py-3 text-sm text-white placeholder-white/25 resize-none outline-none focus:border-neon-green/50 border border-white/8 transition-colors"
                  />
                </div>

                {/* Optional notes */}
                <div>
                  <p className="text-xs font-semibold text-white/40 uppercase tracking-widest mb-2">
                    Notes (optional)
                  </p>
                  <input
                    id="activity-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Any extra context..."
                    maxLength={1000}
                    className="w-full glass rounded-xl px-4 py-2.5 text-sm text-white placeholder-white/25 outline-none focus:border-neon-green/50 border border-white/8 transition-colors"
                  />
                </div>

                {/* CO₂ preview */}
                {selectedMeta && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="glass rounded-xl px-4 py-3 flex items-center justify-between"
                  >
                    <span className="text-xs text-white/40">Est. CO₂ impact</span>
                    <span className="text-sm font-bold text-neon-green">
                      {Math.abs(selectedMeta.defaultCO2).toFixed(1)} kg saved
                    </span>
                  </motion.div>
                )}

                {/* Submit */}
                <motion.button
                  type="submit"
                  disabled={!selectedCategory || !description.trim() || loading || success}
                  whileHover={{ scale: loading || success ? 1 : 1.02 }}
                  whileTap={{ scale: loading || success ? 1 : 0.98 }}
                  className={`w-full py-3.5 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer ${
                    success
                      ? "bg-neon-green/20 text-neon-green"
                      : loading || !selectedCategory || !description.trim()
                      ? "bg-white/5 text-white/30 cursor-not-allowed"
                      : "bg-gradient-to-r from-neon-green to-electric-teal text-white hover:shadow-[0_0_25px_rgba(34,197,94,0.4)]"
                  }`}
                >
                  {success ? (
                    "✅ Logged! Generating mission..."
                  ) : loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Logging...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Log &amp; Get Mission
                    </>
                  )}
                </motion.button>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
