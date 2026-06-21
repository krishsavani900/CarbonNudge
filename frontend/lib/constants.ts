// ============================================================
// constants.ts — App-wide constants for categories, levels, etc.
// ============================================================

import type { CategoryMeta } from "@/types";

export const CATEGORIES: CategoryMeta[] = [
  {
    id: "transport",
    label: "Transport",
    emoji: "🚗",
    description: "Cycling, public transit, EV, walking",
    color: "bg-blue-500/20",
    glowColor: "#3B82F6",
    defaultCO2: -2.4,
  },
  {
    id: "diet",
    label: "Diet",
    emoji: "🍔",
    description: "Plant-based meals, food waste reduction",
    color: "bg-green-500/20",
    glowColor: "#22C55E",
    defaultCO2: -1.7,
  },
  {
    id: "energy",
    label: "Energy",
    emoji: "⚡",
    description: "Renewable energy, reduced consumption",
    color: "bg-yellow-500/20",
    glowColor: "#EAB308",
    defaultCO2: -0.8,
  },
  {
    id: "consumption",
    label: "Consumption",
    emoji: "🛍️",
    description: "Second-hand goods, repair, recycling",
    color: "bg-purple-500/20",
    glowColor: "#A855F7",
    defaultCO2: -3.1,
  },
];

export const DAILY_BUDGET_KG = 8; // avg global daily carbon budget target

export const LEVEL_TITLES: Record<number, string> = {
  1: "Seedling",
  2: "Sprout",
  3: "Sapling",
  4: "Grove Guardian",
  5: "Forest Keeper",
  6: "Eco Warrior",
  7: "Climate Champion",
  8: "Planetary Hero",
  9: "Earth Sage",
  10: "Carbon Zero Legend",
};

export function getLevelTitle(level: number): string {
  return LEVEL_TITLES[Math.min(level, 10)] ?? "Carbon Zero Legend";
}

export const DIFFICULTY_META: Record<
  string,
  { color: string; glow: string; label: string }
> = {
  easy: { color: "text-green-400", glow: "#22C55E", label: "EASY" },
  medium: { color: "text-yellow-400", glow: "#EAB308", label: "MEDIUM" },
  hard: { color: "text-orange-400", glow: "#F97316", label: "HARD" },
  epic: { color: "text-pink-400", glow: "#EC4899", label: "EPIC" },
};
