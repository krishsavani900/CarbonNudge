// ============================================================
// API client — typed wrappers around all backend endpoints
// ============================================================

import type {
  NudgeRequest,
  NudgeResponse,
  ActivityLogCreate,
  ActivityLogResponse,
  ActivityEntry,
  WeeklyStat,
  UserProfile,
  RelatableInsight,
  SquadLeaderboard,
  SquadListItem,
  JoinSquadRequest,
  JoinSquadResponse,
  DecisionNudgeRequest,
  DecisionNudgeResponse,
} from "@/types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

// ---------------------------------------------------------------
// AI Insights
// ---------------------------------------------------------------

export async function generateNudge(payload: NudgeRequest): Promise<NudgeResponse> {
  return apiFetch<NudgeResponse>("/api/generate-nudge", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function acceptNudge(
  nudgeId: number
): Promise<{ message: string; total_xp?: number; level?: number }> {
  return apiFetch(`/api/accept-nudge/${nudgeId}`, { method: "POST" });
}

export async function getNudgeHistory(limit = 5): Promise<NudgeResponse[]> {
  return apiFetch<NudgeResponse[]>(`/api/nudge-history?limit=${limit}`);
}

// ---------------------------------------------------------------
// Activity
// ---------------------------------------------------------------

export async function logActivity(
  payload: ActivityLogCreate
): Promise<ActivityLogResponse> {
  return apiFetch<ActivityLogResponse>("/api/activity/log", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getActivityHistory(limit = 30): Promise<ActivityEntry[]> {
  return apiFetch<ActivityEntry[]>(`/api/activity/history?limit=${limit}`);
}

export async function getWeeklyStats(): Promise<WeeklyStat[]> {
  return apiFetch<WeeklyStat[]>("/api/activity/weekly-stats");
}

export async function getUserProfile(): Promise<UserProfile> {
  return apiFetch<UserProfile>("/api/activity/profile");
}

export async function getRelatableInsight(co2Kg: number): Promise<RelatableInsight> {
  return apiFetch<RelatableInsight>("/api/relatable-insight", {
    method: "POST",
    body: JSON.stringify({ co2_kg: co2Kg }),
  });
}

export async function getSquadLeaderboard(squadId?: number): Promise<SquadLeaderboard> {
  const query = squadId ? `?squad_id=${squadId}` : "";
  return apiFetch<SquadLeaderboard>(`/api/squads/leaderboard${query}`);
}

export async function getSquads(): Promise<SquadListItem[]> {
  return apiFetch<SquadListItem[]>("/api/squads/list");
}

export async function joinSquad(payload: JoinSquadRequest): Promise<JoinSquadResponse> {
  return apiFetch<JoinSquadResponse>("/api/squads/join", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function getDecisionNudge(
  payload: DecisionNudgeRequest
): Promise<DecisionNudgeResponse> {
  return apiFetch<DecisionNudgeResponse>("/api/decision-nudge", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
