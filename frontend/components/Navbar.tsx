"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Leaf, Zap, Flame, Menu, X, Users } from "lucide-react";
import { getUserProfile } from "@/lib/api";
import type { UserProfile } from "@/types";
import { getLevelTitle } from "@/lib/constants";

export default function Navbar() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await getUserProfile();
        setProfile(data);
      } catch {
        // Backend not up yet — show defaults
        setProfile({ id: 1, username: "EcoWarrior", total_xp: 0, level: 1, impact_score: 0, current_streak: 0 });
      }
    };
    fetchProfile();

    // Refresh profile every 30 seconds so XP updates propagate
    const interval = setInterval(fetchProfile, 30_000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const xpToNextLevel = profile ? ((profile.level) * 500) - profile.total_xp % 500 : 500;
  const xpProgress = profile ? ((500 - xpToNextLevel) / 500) * 100 : 0;

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled ? "glass-strong shadow-lg shadow-black/30" : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-neon-green to-electric-teal flex items-center justify-center glow-green">
                <Leaf className="w-4 h-4 text-white" strokeWidth={2.5} />
              </div>
            </div>
            <span className="text-lg font-bold gradient-text tracking-tight">
              CarbonNudge
            </span>
          </div>

          {/* Desktop — Level + XP Bar */}
          <div className="hidden md:flex items-center gap-6">
            <Link
              href="/squads"
              className="inline-flex items-center gap-2 text-sm font-semibold text-white/55 transition-colors hover:text-white"
            >
              <Users className="h-4 w-4" />
              Squads
            </Link>
            {/* Streak Badge */}
            {profile && profile.current_streak > 0 && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="flex items-center gap-1.5 glass rounded-full px-3 py-1.5"
              >
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                <span className="text-xs font-semibold text-orange-400">
                  {profile.current_streak}d streak
                </span>
              </motion.div>
            )}

            {/* XP + Level */}
            <div className="flex items-center gap-3 glass rounded-xl px-4 py-2">
              <div className="flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-neon-green" />
                <span className="text-sm font-bold text-neon-green text-glow-green">
                  {profile?.total_xp.toLocaleString() ?? "0"} XP
                </span>
              </div>

              {/* XP progress bar */}
              <div className="w-24 h-1.5 rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-neon-green to-electric-teal"
                  initial={{ width: 0 }}
                  animate={{ width: `${xpProgress}%` }}
                  transition={{ duration: 1, ease: "easeOut", delay: 0.5 }}
                />
              </div>

              <div className="text-xs">
                <span className="text-white/50">Lv.</span>
                <span className="ml-1 font-bold text-white">
                  {profile?.level ?? 1}
                </span>
              </div>
            </div>

            {/* Level title */}
            <div className="hidden lg:block text-xs text-white/40 font-medium">
              {getLevelTitle(profile?.level ?? 1)}
            </div>
          </div>

          {/* Mobile menu toggle */}
          <button
            className="md:hidden glass rounded-lg p-2"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* Mobile expanded panel */}
          {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="md:hidden pb-4 space-y-3"
          >
            <Link
              href="/squads"
              className="glass rounded-xl px-4 py-3 flex items-center justify-between text-sm font-semibold text-white/75"
              onClick={() => setMobileOpen(false)}
            >
              <span className="inline-flex items-center gap-2">
                <Users className="h-4 w-4" />
                Squads
              </span>
              <span className="text-white/35">Social play</span>
            </Link>
            <div className="glass rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm text-white/60">Level</span>
                <span className="font-bold text-white">
                  {profile?.level ?? 1} — {getLevelTitle(profile?.level ?? 1)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-white/60">Total XP</span>
                <span className="font-bold text-neon-green">
                  {profile?.total_xp.toLocaleString() ?? "0"}
                </span>
              </div>
              {profile && profile.current_streak > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-white/60">Streak</span>
                  <span className="font-bold text-orange-400">
                    🔥 {profile.current_streak} days
                  </span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </motion.header>
  );
}
