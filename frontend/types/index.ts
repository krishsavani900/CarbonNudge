// ============================================================
// Carbon Nudge — Shared TypeScript Types
// ============================================================

/** Activity categories supported by the app */
export type ActivityCategory = "transport" | "diet" | "energy" | "consumption";

/** Mission difficulty tiers */
export type Difficulty = "easy" | "medium" | "hard" | "epic";

/** UI icon identifiers returned by the AI */
export type IconIdentifier =
  | "leaf"
  | "bike"
  | "zap"
  | "recycle"
  | "droplet"
  | "sun"
  | "globe"
  | "flame";

// ---------------------------------------------------------------
// API Request / Response shapes
// ---------------------------------------------------------------

export interface NudgeRequest {
  activity_description: string;
  category: ActivityCategory;
  user_id?: number;
  activity_log_id?: number | null;
}

export interface NudgeResponse {
  mission_title: string;
  difficulty: Difficulty;
  co2_savings_potential_kg: number;
  behavioral_nudge_text: string;
  action_steps: string[];
  xp_reward: number;
  ui_icon_identifier: IconIdentifier;
  nudge_id?: number;
}

export interface ActivityLogCreate {
  description: string;
  category: ActivityCategory;
  co2_impact_kg: number;
  user_id?: number;
  notes?: string;
}

export interface ActivityLogResponse {
  activity_id: number;
  xp_earned: number;
  total_xp: number;
  level: number;
  current_streak: number;
  impact_score: number;
}

export interface ActivityEntry {
  id: number;
  description: string;
  category: ActivityCategory;
  co2_impact_kg: number;
  xp_earned: number;
  timestamp: string;
  notes?: string;
}

export interface WeeklyStat {
  date: string;
  co2_saved_kg: number;
  label: string; // e.g. "Mon", "Tue"
}

export interface UserProfile {
  id: number;
  username: string;
  total_xp: number;
  level: number;
  impact_score: number;
  current_streak: number;
}

export interface RelatableInsight {
  co2_kg: number;
  comparison: string;
  equivalent_metric: string;
  emotional_frame: string;
}

export interface SquadMember {
  user_id: number;
  display_name: string;
  total_xp: number;
  level: number;
  impact_score: number;
  weekly_saved_kg: number;
}

export interface SquadLeaderboard {
  squad: {
    id: number;
    name: string;
    description?: string | null;
    weekly_goal_kg: number;
  };
  collective_saved_kg: number;
  weekly_goal_kg: number;
  goal_progress_percent: number;
  members: SquadMember[];
}

export interface SquadListItem {
  id: number;
  name: string;
  description?: string | null;
  weekly_goal_kg: number;
  member_count: number;
  weekly_saved_kg: number;
  is_joined: boolean;
}

export interface JoinSquadRequest {
  squad_id: number;
  user_id?: number;
  display_name: string;
}

export interface JoinSquadResponse {
  message: string;
  squad: SquadLeaderboard["squad"];
  current_member_count: number;
  leaderboard: SquadLeaderboard;
}

export interface DecisionNudgeRequest {
  intent: string;
  user_id?: number;
}

export interface DecisionNudgeResponse {
  detected_choice: string;
  suggested_swap: string;
  estimated_co2_saved_kg: number;
  nudge_text: string;
  accept_button_label: string;
  category: ActivityCategory;
}

// ---------------------------------------------------------------
// UI-only types
// ---------------------------------------------------------------

export interface CategoryMeta {
  id: ActivityCategory;
  label: string;
  emoji: string;
  description: string;
  color: string;        // Tailwind bg color class
  glowColor: string;   // CSS hex for glow shadow
  defaultCO2: number;  // Default CO₂ impact in kg (negative = saved)
}
