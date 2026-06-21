"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Trees,
  Users,
  Sparkles,
} from "lucide-react";

import { getSquads, getSquadLeaderboard, getUserProfile, joinSquad } from "@/lib/api";
import type { SquadLeaderboard, SquadListItem, UserProfile } from "@/types";

function LeaderboardPanel({ leaderboard }: { leaderboard: SquadLeaderboard | null }) {
  if (!leaderboard) {
    return (
      <div className="glass rounded-3xl p-6 text-sm text-white/40">
        Select a squad to load the leaderboard.
      </div>
    );
  }

  return (
    <div className="glass-strong rounded-3xl p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-white/40">Squad leaderboard</p>
          <h2 className="mt-1 text-2xl font-bold text-white">{leaderboard.squad.name}</h2>
        </div>
        <div className="rounded-full border border-neon-green/20 bg-neon-green/10 px-3 py-1 text-xs font-semibold text-neon-green">
          {leaderboard.collective_saved_kg.toFixed(1)} kg saved
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="glass rounded-2xl p-4">
          <p className="text-xs uppercase tracking-widest text-white/35">Weekly goal</p>
          <p className="mt-2 text-2xl font-bold text-white">{leaderboard.weekly_goal_kg.toFixed(0)} kg</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-xs uppercase tracking-widest text-white/35">Progress</p>
          <p className="mt-2 text-2xl font-bold text-white">{leaderboard.goal_progress_percent.toFixed(1)}%</p>
        </div>
        <div className="glass rounded-2xl p-4">
          <p className="text-xs uppercase tracking-widest text-white/35">Members</p>
          <p className="mt-2 text-2xl font-bold text-white">{leaderboard.members.length}</p>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-4">
        <div className="mb-3 flex items-center justify-between text-xs uppercase tracking-widest text-white/35">
          <span>Island upgrade</span>
          <span>{Math.min(100, leaderboard.goal_progress_percent).toFixed(0)}%</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-white/8">
          <div
            className="h-full rounded-full bg-gradient-to-r from-electric-teal to-neon-green transition-[width] duration-500"
            style={{ width: `${Math.min(100, leaderboard.goal_progress_percent)}%` }}
          />
        </div>
        <p className="mt-3 text-sm text-white/70">
          {leaderboard.collective_saved_kg >= leaderboard.weekly_goal_kg
            ? "Squad 3D Island levels up!"
            : `${(leaderboard.weekly_goal_kg - leaderboard.collective_saved_kg).toFixed(1)} kg to unlock the level-up.`}
        </p>
      </div>

      <div className="mt-5 grid gap-3">
        {leaderboard.members.map((member, index) => (
          <div
            key={member.user_id}
            className="flex items-center gap-3 rounded-2xl border border-white/8 bg-white/3 p-4"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-neon-green/10 text-sm font-bold text-neon-green">
              {index + 1}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-white">{member.display_name}</p>
              <p className="text-xs text-white/40">
                Lv. {member.level} · {member.weekly_saved_kg.toFixed(1)} kg saved this week
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-white">{member.total_xp.toLocaleString()} XP</p>
              <p className="text-xs text-white/35">Impact {member.impact_score.toFixed(1)}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function SquadsPage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [displayName, setDisplayName] = useState("EcoWarrior");
  const [squads, setSquads] = useState<SquadListItem[]>([]);
  const [selectedSquadId, setSelectedSquadId] = useState<number | null>(null);
  const [leaderboard, setLeaderboard] = useState<SquadLeaderboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
  const [joiningId, setJoiningId] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const [profileData, squadData] = await Promise.all([getUserProfile(), getSquads()]);
        if (!active) return;

        setProfile(profileData);
        setDisplayName(profileData.username || "EcoWarrior");
        setSquads(squadData);
        const initial = squadData.find((squad) => squad.is_joined)?.id ?? squadData[0]?.id ?? null;
        setSelectedSquadId(initial);
      } catch (err) {
        console.error("Failed to load squads:", err);
        if (active) setError("Could not load squads right now.");
      } finally {
        if (active) setLoading(false);
      }
    }

    void bootstrap();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedSquadId) {
      setLeaderboard(null);
      return;
    }

    let active = true;
    setLoadingLeaderboard(true);
    getSquadLeaderboard(selectedSquadId)
      .then((data) => {
        if (active) setLeaderboard(data);
      })
      .catch((err) => {
        console.error("Failed to load leaderboard:", err);
        if (active) setError("Could not load the leaderboard right now.");
      })
      .finally(() => {
        if (active) setLoadingLeaderboard(false);
      });

    return () => {
      active = false;
    };
  }, [selectedSquadId]);

  async function handleJoin(squad: SquadListItem) {
    const name = displayName.trim();
    if (name.length < 2) {
      setError("Use a display name with at least 2 characters.");
      return;
    }

    setJoiningId(squad.id);
    setError("");
    try {
      const result = await joinSquad({
        squad_id: squad.id,
        user_id: profile?.id ?? 1,
        display_name: name,
      });
      setSelectedSquadId(result.squad.id);
      setLeaderboard(result.leaderboard);
      setProfile((current) =>
        current ? { ...current, username: name } : current
      );
      setSquads(await getSquads());
    } catch (err) {
      console.error("Join squad failed:", err);
      setError("Could not join that squad right now.");
    } finally {
      setJoiningId(null);
    }
  }

  const progress = leaderboard?.goal_progress_percent ?? 0;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-white/40">
            Social accountability
          </p>
          <h1 className="mt-2 text-3xl font-bold gradient-text sm:text-4xl">Squads</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/50">
            Join a squad, climb the leaderboard, and unlock a greener shared island together.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white/80 transition-colors hover:bg-white/10"
        >
          Back to dashboard
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mb-6 rounded-3xl border border-electric-teal/20 bg-electric-teal/10 p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-electric-teal">
              <Users className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-widest">Team Dashboard</span>
            </div>
            <h2 className="mt-2 text-2xl font-bold text-white">Pick your crew and push the island forward.</h2>
          </div>
          <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
            <p className="text-xs uppercase tracking-widest text-white/40">Current identity</p>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value.slice(0, 100))}
              minLength={2}
              maxLength={100}
              className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none placeholder:text-white/30 focus:border-neon-green/50 sm:w-64"
              placeholder="Display name"
            />
          </div>
        </div>
        {error && <p className="mt-3 text-sm text-red-300">{error}</p>}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1.4fr]">
        <div className="space-y-4">
          <div className="glass-strong rounded-3xl p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-white/40">Collective goal</p>
                <p className="mt-1 text-2xl font-bold text-white">
                  {leaderboard ? leaderboard.collective_saved_kg.toFixed(1) : "0.0"} / 50 kg
                </p>
              </div>
              <div className="rounded-2xl bg-neon-green/10 p-3 text-neon-green">
                <Trees className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-white/8">
              <div
                className="h-full rounded-full bg-gradient-to-r from-electric-teal to-neon-green transition-[width] duration-500"
                style={{ width: `${Math.min(100, progress)}%` }}
              />
            </div>
            <p className="mt-3 text-sm text-white/70">
              {leaderboard?.collective_saved_kg && leaderboard.collective_saved_kg >= 50
                ? "Squad 3D Island levels up!"
                : `${(50 - (leaderboard?.collective_saved_kg ?? 0)).toFixed(1)} kg to level up the shared island.`}
            </p>
          </div>

          <div className="grid gap-3">
            {loading ? (
              <div className="glass rounded-3xl p-6 text-sm text-white/40">Loading squads...</div>
            ) : (
              squads.map((squad) => {
                const active = squad.id === selectedSquadId;
                return (
                  <motion.div
                    key={squad.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedSquadId(squad.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setSelectedSquadId(squad.id);
                      }
                    }}
                    whileHover={{ y: -2 }}
                    className={`rounded-3xl border p-5 text-left transition-colors ${
                      active
                        ? "border-neon-green/40 bg-neon-green/10"
                        : "border-white/10 bg-white/[0.03] hover:border-white/20"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-bold text-white">{squad.name}</h3>
                          {squad.is_joined && (
                            <span className="rounded-full bg-neon-green/15 px-2 py-0.5 text-[11px] font-semibold text-neon-green">
                              Joined
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-white/50">{squad.description}</p>
                      </div>
                      <div className="rounded-2xl bg-black/20 px-3 py-2 text-right">
                        <p className="text-xs uppercase tracking-widest text-white/35">Saved</p>
                        <p className="text-sm font-bold text-white">{squad.weekly_saved_kg.toFixed(1)} kg</p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm text-white/50">
                        {squad.member_count} members · Goal {squad.weekly_goal_kg.toFixed(0)} kg
                      </p>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleJoin(squad);
                        }}
                        disabled={joiningId === squad.id}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-electric-teal to-neon-green px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
                      >
                        {joiningId === squad.id ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Joining...
                          </>
                        ) : squad.is_joined ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            Current squad
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4" />
                            Join squad
                          </>
                        )}
                      </button>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </div>

        <div className="space-y-4">
          {loadingLeaderboard ? (
            <div className="glass rounded-3xl p-6 text-sm text-white/40">Loading leaderboard...</div>
          ) : (
            <LeaderboardPanel leaderboard={leaderboard} />
          )}
        </div>
      </div>
    </div>
  );
}
