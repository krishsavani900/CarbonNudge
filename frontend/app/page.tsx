"use client";

/**
 * Dashboard — main page assembling all components together.
 * Steps 3 & 4 full implementation.
 */

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Zap, Leaf, Flame, Globe, Trees, Gauge } from "lucide-react";

import DailyCarbonRing from "@/components/DailyCarbonRing";
import NudgeCard from "@/components/NudgeCard";
import ImpactChart from "@/components/ImpactChart";
import StatCard from "@/components/StatCard";
import ActivityFeed from "@/components/ActivityFeed";
import ActivityLogger from "@/components/ActivityLogger";
import LivingWorld3D from "@/components/LivingWorld3D";
import DecisionSimulator from "@/components/DecisionSimulator";
import {
  NudgeCardSkeleton,
  ChartSkeleton,
  StatCardSkeleton,
} from "@/components/SkeletonLoaders";

import {
  getWeeklyStats,
  getActivityHistory,
  getUserProfile,
  getNudgeHistory,
  getRelatableInsight,
} from "@/lib/api";

import type {
  NudgeResponse,
  WeeklyStat,
  ActivityEntry,
  UserProfile,
  RelatableInsight,
} from "@/types";

export default function DashboardPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [nudge, setNudge] = useState<NudgeResponse | null>(null);
  const [weeklyStats, setWeeklyStats] = useState<WeeklyStat[]>([]);
  const [activities, setActivities] = useState<ActivityEntry[]>([]);
  const [relatableInsight, setRelatableInsight] = useState<RelatableInsight | null>(null);

  const [loadingNudge, setLoadingNudge] = useState(true);
  const [loadingChart, setLoadingChart] = useState(true);
  const [loadingProfile, setLoadingProfile] = useState(true);

  const todaySaved = activities
    .filter((a) => {
      const d = new Date(a.timestamp);
      const now = new Date();
      return d.toDateString() === now.toDateString() && a.co2_impact_kg < 0;
    })
    .reduce((sum, a) => sum + Math.abs(a.co2_impact_kg), 0);

  useEffect(() => {
    let isMounted = true;

    async function loadDashboard() {
      try {
        const [profileData, stats, history, nudges] = await Promise.all([
          getUserProfile(),
          getWeeklyStats(),
          getActivityHistory(20),
          getNudgeHistory(1),
        ]);

        if (!isMounted) return;

        setProfile(profileData);
        setWeeklyStats(stats);
        setActivities(history);
        setNudge(nudges[0] ?? null);

        if (profileData.impact_score > 0) {
          const insight = await getRelatableInsight(-profileData.impact_score);
          if (isMounted) {
            setRelatableInsight(insight);
          }
        }
      } catch (err) {
        console.error("Dashboard fetch error:", err);
      } finally {
        if (isMounted) {
          setLoadingProfile(false);
          setLoadingChart(false);
          setLoadingNudge(false);
        }
      }
    }

    void loadDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  const refreshDashboard = () => {
    Promise.all([
      getActivityHistory(20),
      getWeeklyStats(),
      getUserProfile(),
    ]).then(([history, stats, profileData]) => {
      setActivities(history);
      setWeeklyStats(stats);
      setProfile(profileData);
      if (profileData.impact_score > 0) {
        getRelatableInsight(-profileData.impact_score).then(setRelatableInsight);
      }
    });
  };

  const handleNewNudge = (newNudge: NudgeResponse) => {
    setNudge(newNudge);
    // Refresh activities and stats after a log
    setTimeout(() => {
      refreshDashboard();
    }, 500);
  };

  const handleNudgeAccepted = () => {
    getUserProfile().then(setProfile);
  };

  const impactScore = Math.min(profile?.impact_score ?? 0, 100);
  const worldStatus =
    impactScore < 40 ? "Recovering" : impactScore > 80 ? "Thriving" : "Stabilizing";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28">
      {/* Page heading */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold gradient-text">Your Impact Dashboard</h1>
        <p className="text-white/40 text-sm mt-1">
          Track your carbon footprint, complete missions, and drive real change.
        </p>
      </motion.div>

      {/* Living world */}
      <div className="relative mb-8">
        <LivingWorld3D impactScore={impactScore} />
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="pointer-events-none absolute inset-x-4 bottom-4 grid gap-3 sm:inset-x-6 sm:grid-cols-3"
        >
          <div className="glass rounded-2xl p-4">
            <div className="flex items-center gap-2 text-white/45">
              <Gauge className="h-4 w-4 text-electric-teal" />
              <span className="text-xs font-semibold uppercase tracking-widest">
                Impact Score
              </span>
            </div>
            <p className="mt-2 text-3xl font-bold text-white">
              {impactScore.toFixed(1)}
            </p>
          </div>
          <div className="glass rounded-2xl p-4">
            <div className="flex items-center gap-2 text-white/45">
              <Trees className="h-4 w-4 text-neon-green" />
              <span className="text-xs font-semibold uppercase tracking-widest">
                Atmosphere
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{worldStatus}</p>
          </div>
          <div className="glass rounded-2xl p-4">
            <div className="flex items-center gap-2 text-white/45">
              <Zap className="h-4 w-4 text-yellow-400" />
              <span className="text-xs font-semibold uppercase tracking-widest">
                Level
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              Level {profile?.level ?? 1}
            </p>
          </div>
        </motion.div>
      </div>

      {relatableInsight && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="mb-8 rounded-2xl border border-neon-green/20 bg-neon-green/10 p-4"
        >
          <p className="text-xs font-semibold uppercase tracking-widest text-neon-green">
            Relatable Impact
          </p>
          <p className="mt-2 text-sm text-white/80">{relatableInsight.comparison}</p>
          <p className="mt-1 text-xs text-white/45">{relatableInsight.emotional_frame}</p>
        </motion.div>
      )}

      <DecisionSimulator onSwapAccepted={refreshDashboard} />

      {/* Stat cards row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {loadingProfile ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </>
        ) : (
          <>
            <StatCard
              label="Total XP"
              value={`${profile?.total_xp.toLocaleString() ?? 0}`}
              subtitle="Keep logging to earn more"
              icon={Zap}
              iconColor="text-yellow-400"
              glowColor="#EAB308"
              delay={0}
            />
            <StatCard
              label="CO₂ Saved"
              value={`${profile?.impact_score.toFixed(1) ?? "0.0"} kg`}
              subtitle="Total lifetime savings"
              icon={Leaf}
              iconColor="text-neon-green"
              glowColor="#22C55E"
              delay={0.08}
            />
            <StatCard
              label="Streak"
              value={`${profile?.current_streak ?? 0} days`}
              subtitle="Don't break the chain!"
              icon={Flame}
              iconColor="text-orange-400"
              glowColor="#F97316"
              delay={0.16}
            />
            <StatCard
              label="Level"
              value={`Level ${profile?.level ?? 1}`}
              subtitle={profile?.username ?? "EcoWarrior"}
              icon={Globe}
              iconColor="text-electric-teal"
              glowColor="#06B6D4"
              delay={0.24}
            />
          </>
        )}
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left column: Ring + Chart */}
        <div className="lg:col-span-1 space-y-6">
          <DailyCarbonRing savedToday={todaySaved} />
          {loadingChart ? (
            <ChartSkeleton />
          ) : (
            <ImpactChart data={weeklyStats} />
          )}
        </div>

        {/* Right column: Nudge + Activity feed */}
        <div className="lg:col-span-2 space-y-6">
          {/* AI Mission */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs font-bold text-white/40 uppercase tracking-widest">
                Active Mission
              </span>
              <div className="flex-1 h-px bg-white/8" />
            </div>
            {loadingNudge ? (
              <NudgeCardSkeleton />
            ) : nudge ? (
              <NudgeCard nudge={nudge} onAccepted={handleNudgeAccepted} />
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass rounded-2xl p-8 text-center space-y-3 border border-dashed border-white/15"
              >
                <p className="text-3xl">🎯</p>
                <p className="text-white/60 text-sm">No mission yet.</p>
                <p className="text-white/35 text-xs">
                  Log your first eco-action using the + button to receive your first AI mission!
                </p>
              </motion.div>
            )}
          </div>

          {/* Activity feed */}
          <div>
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs font-bold text-white/40 uppercase tracking-widest">
                Recent Activity
              </span>
              <div className="flex-1 h-px bg-white/8" />
            </div>
            <ActivityFeed activities={activities} />
          </div>
        </div>
      </div>

      {/* Floating logger */}
      <ActivityLogger onActivityLogged={handleNewNudge} />
    </div>
  );
}
