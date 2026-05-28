import {
  BookOpen,
  Briefcase,
  type LucideIcon,
} from "lucide-react-native";

import type { Database, HabitCategory } from "./database.types";

/* =========================================================
   TYPES
   ========================================================= */
export type Habit = Database["public"]["Tables"]["habits"]["Row"];

export interface HabitEntry {
  completed?: boolean;
  forgiven?: boolean;
  reflection?: string;
  completedAt?: string;
}

export interface DayLog {
  habits: Record<string, HabitEntry>;
  mood: number | null;
}

/** Denormalized log shape keyed by date 'YYYY-MM-DD' — mirrors the web app. */
export type Logs = Record<string, DayLog>;

export interface ForgivenessState {
  month: string;
  used: number;
}

/* =========================================================
   DATE / TIME HELPERS
   ========================================================= */
const pad = (n: number): string => String(n).padStart(2, "0");
export const dateKey = (d: Date): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayKey = (): string => dateKey(new Date());
export const daysAgoKey = (n: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dateKey(d);
};
export const monthKey = (d: Date = new Date()): string =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
export const niceDate = (d: Date = new Date()): string =>
  d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
export const isEvening = (): boolean => {
  const h = new Date().getHours();
  return h >= 18 || h < 4;
};

/* =========================================================
   STATS (ported verbatim from the web reference)
   ========================================================= */
export function computeStreak(habitId: string, logs: Logs): number {
  let streak = 0;
  const todayDone = logs[todayKey()]?.habits?.[habitId]?.completed;
  const startOffset = todayDone ? 0 : 1;
  for (let i = startOffset; i < 365; i++) {
    const key = daysAgoKey(i);
    const log = logs[key];
    const done = log?.habits?.[habitId]?.completed;
    const forgiven = log?.habits?.[habitId]?.forgiven;
    if (done || forgiven) streak++;
    else break;
  }
  return streak;
}

export function computeMomentum(
  habitId: string,
  logs: Logs,
  days = 30,
): number {
  let count = 0;
  for (let i = 0; i < days; i++) {
    const log = logs[daysAgoKey(i)];
    if (log?.habits?.[habitId]?.completed || log?.habits?.[habitId]?.forgiven)
      count++;
  }
  return Math.round((count / days) * 100);
}

export function overallMomentum(
  habits: Habit[],
  logs: Logs,
  days = 30,
): number {
  if (!habits.length) return 0;
  const total = habits.reduce(
    (s, h) => s + computeMomentum(h.id, logs, days),
    0,
  );
  return Math.round(total / habits.length);
}

export interface MomentumPoint {
  offset: number;
  pct: number;
  hasData: boolean;
}

export function momentumSeries(
  habits: Habit[],
  logs: Logs,
  days = 30,
): MomentumPoint[] {
  const series: MomentumPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const log = logs[daysAgoKey(i)];
    if (!habits.length || !log?.habits) {
      series.push({ offset: i, pct: 0, hasData: !!log });
      continue;
    }
    let done = 0;
    habits.forEach((h) => {
      if (log.habits[h.id]?.completed || log.habits[h.id]?.forgiven) done++;
    });
    series.push({
      offset: i,
      pct: Math.round((done / habits.length) * 100),
      hasData: true,
    });
  }
  return series;
}

export function momentumTrend(habits: Habit[], logs: Logs): number {
  if (!habits.length) return 0;
  const recent =
    habits.reduce((s, h) => {
      let c = 0;
      for (let i = 0; i < 7; i++) {
        const log = logs[daysAgoKey(i)];
        if (log?.habits?.[h.id]?.completed) c++;
      }
      return s + c / 7;
    }, 0) / habits.length;
  const prior =
    habits.reduce((s, h) => {
      let c = 0;
      for (let i = 7; i < 14; i++) {
        const log = logs[daysAgoKey(i)];
        if (log?.habits?.[h.id]?.completed) c++;
      }
      return s + c / 7;
    }, 0) / habits.length;
  return recent - prior;
}

export function missedYesterday(habitId: string, logs: Logs): boolean {
  const y = logs[daysAgoKey(1)];
  if (!y) return false;
  const entry = y.habits?.[habitId];
  if (!entry) return true;
  return !entry.completed && !entry.forgiven;
}

export function identityCountThisWeek(habits: Habit[], logs: Logs): number {
  let count = 0;
  const now = new Date();
  const day = now.getDay();
  for (let i = 0; i <= day; i++) {
    const log = logs[daysAgoKey(i)];
    if (!log?.habits) continue;
    habits.forEach((h) => {
      if (log.habits[h.id]?.completed) count++;
    });
  }
  return count;
}

export interface MoodCorrelation {
  high: number | null;
  low: number | null;
  highCount: number;
  lowCount: number;
}

export function moodCompletionCorrelation(
  habits: Habit[],
  logs: Logs,
): MoodCorrelation {
  const fullDays: number[] = [];
  const lowDays: number[] = [];
  for (let i = 0; i < 30; i++) {
    const log = logs[daysAgoKey(i)];
    if (!log || typeof log.mood !== "number" || !habits.length) continue;
    let done = 0;
    habits.forEach((h) => {
      if (log.habits?.[h.id]?.completed) done++;
    });
    const ratio = done / habits.length;
    if (ratio >= 0.75) fullDays.push(log.mood);
    else if (ratio <= 0.25) lowDays.push(log.mood);
  }
  const avg = (a: number[]): number | null =>
    a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
  return {
    high: avg(fullDays),
    low: avg(lowDays),
    highCount: fullDays.length,
    lowCount: lowDays.length,
  };
}

/* =========================================================
   CATEGORIES + EXAMPLES
   ========================================================= */
export interface CategoryMeta {
  name: string;
  icon: LucideIcon;
  accent: "cyan" | "amber";
}

export const CATEGORIES: Record<HabitCategory, CategoryMeta> = {
  learning: { name: "Learning & Growth", icon: BookOpen, accent: "cyan" },
  work: { name: "Work & Productivity", icon: Briefcase, accent: "amber" },
};

export interface ExampleHabit {
  name: string;
  category: HabitCategory;
  cue: string;
  routine: string;
  reward: string;
}

export const EXAMPLE_HABITS: ExampleHabit[] = [
  { name: "Read 10 pages", category: "learning", cue: "After morning coffee", routine: "Read non-fiction for 10 pages", reward: "Mark progress in book log" },
  { name: "Practice a new skill 20 min", category: "learning", cue: "Right after lunch", routine: "20 min focused practice (no phone)", reward: "Note one thing learned" },
  { name: "Watch 1 lesson", category: "learning", cue: "After dinner cleanup", routine: "Watch one course lesson + take 3 notes", reward: "Log on tracker" },
  { name: "Deep work block", category: "work", cue: "Sit at desk, water on table", routine: "90 min deep work, phone in drawer", reward: "Stretch + check off" },
  { name: "Inbox to zero", category: "work", cue: "End of work day", routine: "Process inbox until empty (max 20 min)", reward: "Close laptop with intent" },
  { name: "Plan tomorrow", category: "work", cue: "Before logging off", routine: "Write top 3 priorities for tomorrow", reward: "Phone-free evening" },
];
