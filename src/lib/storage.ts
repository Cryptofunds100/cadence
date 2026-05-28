import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { useMemo } from "react";

import { useAuthStore } from "./auth";
import type { Database, HabitCategory } from "./database.types";
import {
  monthKey,
  todayKey,
  daysAgoKey,
  type ForgivenessState,
  type Habit,
  type Logs,
} from "./stats";
import { supabase } from "./supabase";

type DailyLogRow = Database["public"]["Tables"]["daily_logs"]["Row"];
type MoodLogRow = Database["public"]["Tables"]["mood_logs"]["Row"];
type ReviewRow = Database["public"]["Tables"]["weekly_reviews"]["Row"];
type ReviewSource = Database["public"]["Tables"]["weekly_reviews"]["Row"]["source"];

/** Date (YYYY-MM-DD) of the most recent Sunday — the current review week. */
export function weekOfKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - d.getDay());
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/* ---------- query keys ---------- */
const keys = {
  habits: (uid: string) => ["habits", uid] as const,
  dailyLogs: (uid: string) => ["daily_logs", uid] as const,
  moodLogs: (uid: string) => ["mood_logs", uid] as const,
  forgiveness: (uid: string) => ["forgiveness", uid, monthKey()] as const,
  review: (uid: string) => ["weekly_review", uid, weekOfKey()] as const,
};

/* =========================================================
   QUERIES
   ========================================================= */
export function useHabits() {
  const uid = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: keys.habits(uid ?? "anon"),
    enabled: !!uid,
    queryFn: async (): Promise<Habit[]> => {
      const { data, error } = await supabase
        .from("habits")
        .select("*")
        .is("archived_at", null)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });
}

function useDailyLogs() {
  const uid = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: keys.dailyLogs(uid ?? "anon"),
    enabled: !!uid,
    queryFn: async (): Promise<DailyLogRow[]> => {
      const { data, error } = await supabase.from("daily_logs").select("*");
      if (error) throw error;
      return data;
    },
  });
}

function useMoodLogs() {
  const uid = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: keys.moodLogs(uid ?? "anon"),
    enabled: !!uid,
    queryFn: async (): Promise<MoodLogRow[]> => {
      const { data, error } = await supabase.from("mood_logs").select("*");
      if (error) throw error;
      return data;
    },
  });
}

export function useForgiveness() {
  const uid = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: keys.forgiveness(uid ?? "anon"),
    enabled: !!uid,
    queryFn: async (): Promise<ForgivenessState> => {
      const { data, error } = await supabase
        .from("forgiveness_tokens")
        .select("*")
        .eq("month", monthKey())
        .maybeSingle();
      if (error) throw error;
      return { month: monthKey(), used: data?.used ?? 0 };
    },
  });
}

/* =========================================================
   NORMALIZED ROWS -> DENORMALIZED LOGS (the linchpin)
   ========================================================= */
export function buildLogs(daily: DailyLogRow[], mood: MoodLogRow[]): Logs {
  const logs: Logs = {};
  const ensure = (date: string) => {
    if (!logs[date]) logs[date] = { habits: {}, mood: null };
    return logs[date];
  };
  for (const row of daily) {
    const day = ensure(row.date);
    day.habits[row.habit_id] = {
      completed: row.completed,
      forgiven: row.forgiven,
      reflection: row.reflection ?? undefined,
      completedAt: row.completed_at ?? undefined,
    };
  }
  for (const row of mood) {
    ensure(row.date).mood = row.mood;
  }
  return logs;
}

export interface DashboardData {
  habits: Habit[];
  logs: Logs;
  forgiveness: ForgivenessState;
  isLoading: boolean;
  isError: boolean;
  refetch: () => void;
  rawDaily: DailyLogRow[];
  rawMood: MoodLogRow[];
}

export function useDashboardData(): DashboardData {
  const habitsQ = useHabits();
  const dailyQ = useDailyLogs();
  const moodQ = useMoodLogs();
  const forgivenessQ = useForgiveness();

  const rawDaily = useMemo(() => dailyQ.data ?? [], [dailyQ.data]);
  const rawMood = useMemo(() => moodQ.data ?? [], [moodQ.data]);
  const logs = useMemo(() => buildLogs(rawDaily, rawMood), [rawDaily, rawMood]);

  return {
    habits: habitsQ.data ?? [],
    logs,
    forgiveness: forgivenessQ.data ?? { month: monthKey(), used: 0 },
    isLoading:
      habitsQ.isLoading ||
      dailyQ.isLoading ||
      moodQ.isLoading ||
      forgivenessQ.isLoading,
    isError:
      habitsQ.isError ||
      dailyQ.isError ||
      moodQ.isError ||
      forgivenessQ.isError,
    refetch: () => {
      void habitsQ.refetch();
      void dailyQ.refetch();
      void moodQ.refetch();
      void forgivenessQ.refetch();
    },
    rawDaily,
    rawMood,
  };
}

/* =========================================================
   MUTATIONS (optimistic; all writes funnel through here)
   ========================================================= */

/** Optimistically replace/add a daily_logs row in the cache. */
function patchDailyCache(
  qc: QueryClient,
  uid: string,
  habitId: string,
  date: string,
  patch: Partial<DailyLogRow>,
): DailyLogRow[] {
  const prev = qc.getQueryData<DailyLogRow[]>(keys.dailyLogs(uid)) ?? [];
  const idx = prev.findIndex(
    (r) => r.habit_id === habitId && r.date === date,
  );
  let next: DailyLogRow[];
  if (idx >= 0) {
    next = prev.map((r, i) => (i === idx ? { ...r, ...patch } : r));
  } else {
    next = [
      ...prev,
      {
        id: `optimistic-${habitId}-${date}`,
        user_id: uid,
        habit_id: habitId,
        date,
        completed: false,
        forgiven: false,
        reflection: null,
        completed_at: null,
        ...patch,
      },
    ];
  }
  qc.setQueryData(keys.dailyLogs(uid), next);
  return prev;
}

interface DailyEdit {
  habitId: string;
  date: string;
  patch: {
    completed?: boolean;
    forgiven?: boolean;
    reflection?: string | null;
    completed_at?: string | null;
  };
}

/** check / uncheck / reflect / forgive all reduce to a daily_logs upsert. */
export function useEditDailyLog() {
  const uid = useAuthStore((s) => s.session?.user.id) ?? "anon";
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ habitId, date, patch }: DailyEdit) => {
      const { error } = await supabase.from("daily_logs").upsert(
        {
          user_id: uid,
          habit_id: habitId,
          date,
          ...patch,
        },
        { onConflict: "habit_id,date" },
      );
      if (error) throw error;
    },
    onMutate: async ({ habitId, date, patch }) => {
      await qc.cancelQueries({ queryKey: keys.dailyLogs(uid) });
      const prev = patchDailyCache(qc, uid, habitId, date, patch);
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(keys.dailyLogs(uid), ctx.prev);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: keys.dailyLogs(uid) });
    },
  });
}

export function useSetMood() {
  const uid = useAuthStore((s) => s.session?.user.id) ?? "anon";
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (mood: number) => {
      const { error } = await supabase
        .from("mood_logs")
        .upsert(
          { user_id: uid, date: todayKey(), mood },
          { onConflict: "user_id,date" },
        );
      if (error) throw error;
    },
    onMutate: async (mood) => {
      await qc.cancelQueries({ queryKey: keys.moodLogs(uid) });
      const prev = qc.getQueryData<MoodLogRow[]>(keys.moodLogs(uid)) ?? [];
      const date = todayKey();
      const idx = prev.findIndex((r) => r.date === date);
      const next =
        idx >= 0
          ? prev.map((r, i) => (i === idx ? { ...r, mood } : r))
          : [
              ...prev,
              {
                id: `optimistic-mood-${date}`,
                user_id: uid,
                date,
                mood,
              },
            ];
      qc.setQueryData(keys.moodLogs(uid), next);
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(keys.moodLogs(uid), ctx.prev);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: keys.moodLogs(uid) });
    },
  });
}

/** Use a forgiveness token on yesterday's missed habit. */
export function useForgive() {
  const uid = useAuthStore((s) => s.session?.user.id) ?? "anon";
  const qc = useQueryClient();
  const editDaily = useEditDailyLog();
  return useMutation({
    mutationFn: async ({
      habitId,
      currentUsed,
    }: {
      habitId: string;
      currentUsed: number;
    }) => {
      if (currentUsed >= 2) return;
      await editDaily.mutateAsync({
        habitId,
        date: daysAgoKey(1),
        patch: { forgiven: true },
      });
      const { error } = await supabase.from("forgiveness_tokens").upsert(
        { user_id: uid, month: monthKey(), used: currentUsed + 1 },
        { onConflict: "user_id,month" },
      );
      if (error) throw error;
    },
    onMutate: async ({ currentUsed }) => {
      await qc.cancelQueries({ queryKey: keys.forgiveness(uid) });
      const prev = qc.getQueryData<ForgivenessState>(keys.forgiveness(uid));
      qc.setQueryData(keys.forgiveness(uid), {
        month: monthKey(),
        used: Math.min(2, currentUsed + 1),
      });
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(keys.forgiveness(uid), ctx.prev);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: keys.forgiveness(uid) });
    },
  });
}

export interface HabitInput {
  name: string;
  category: HabitCategory;
  cue: string;
  routine: string;
  reward: string;
}

export function useUpsertHabit() {
  const uid = useAuthStore((s) => s.session?.user.id) ?? "anon";
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id?: string;
      input: HabitInput;
    }): Promise<Habit> => {
      if (id) {
        const { data, error } = await supabase
          .from("habits")
          .update(input)
          .eq("id", id)
          .select("*")
          .single();
        if (error) throw error;
        return data;
      }
      const { data, error } = await supabase
        .from("habits")
        .insert({ user_id: uid, ...input })
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: keys.habits(uid) });
    },
  });
}

/* =========================================================
   EXPORT / IMPORT (escape hatch — web-compatible schema)
   ========================================================= */
interface BackupHabit {
  id: string;
  name: string;
  category: HabitCategory;
  cue: string | null;
  routine: string | null;
  reward: string | null;
  createdAt: string;
}
export interface Backup {
  __schema: "habit_tracker_v1";
  exportedAt: string;
  habits: BackupHabit[];
  daily_logs: Logs;
  identity: string;
  forgiveness_tokens: ForgivenessState;
}

export async function exportBackup(uid: string): Promise<Backup> {
  const [habitsRes, dailyRes, moodRes, forgRes, profRes] = await Promise.all([
    supabase.from("habits").select("*").is("archived_at", null),
    supabase.from("daily_logs").select("*"),
    supabase.from("mood_logs").select("*"),
    supabase.from("forgiveness_tokens").select("*").eq("month", monthKey()).maybeSingle(),
    supabase.from("profiles").select("identity_statement").eq("id", uid).maybeSingle(),
  ]);
  const habits = (habitsRes.data ?? []).map((h) => ({
    id: h.id,
    name: h.name,
    category: h.category,
    cue: h.cue,
    routine: h.routine,
    reward: h.reward,
    createdAt: h.created_at,
  }));
  return {
    __schema: "habit_tracker_v1",
    exportedAt: new Date().toISOString(),
    habits,
    daily_logs: buildLogs(dailyRes.data ?? [], moodRes.data ?? []),
    identity:
      profRes.data?.identity_statement ??
      "Someone who shows up daily for the work that matters.",
    forgiveness_tokens: { month: monthKey(), used: forgRes.data?.used ?? 0 },
  };
}

/** Restores a backup into the account (inserts habits + their logs). */
export async function importBackup(uid: string, raw: unknown): Promise<void> {
  const data = raw as Partial<Backup>;
  if (data.__schema !== "habit_tracker_v1") {
    throw new Error("This file isn't a habit tracker export.");
  }
  // Insert habits, remap old id -> new id.
  const idMap = new Map<string, string>();
  for (const h of data.habits ?? []) {
    const { data: inserted, error } = await supabase
      .from("habits")
      .insert({
        user_id: uid,
        name: h.name,
        category: h.category,
        cue: h.cue,
        routine: h.routine,
        reward: h.reward,
      })
      .select("id")
      .single();
    if (error) throw error;
    idMap.set(h.id, inserted.id);
  }
  // Restore logs (daily + mood) from the denormalized object.
  const dailyRows: Database["public"]["Tables"]["daily_logs"]["Insert"][] = [];
  const moodRows: Database["public"]["Tables"]["mood_logs"]["Insert"][] = [];
  for (const [date, day] of Object.entries(data.daily_logs ?? {})) {
    if (typeof day.mood === "number")
      moodRows.push({ user_id: uid, date, mood: day.mood });
    for (const [oldId, entry] of Object.entries(day.habits ?? {})) {
      const newId = idMap.get(oldId);
      if (!newId) continue;
      dailyRows.push({
        user_id: uid,
        habit_id: newId,
        date,
        completed: !!entry.completed,
        forgiven: !!entry.forgiven,
        reflection: entry.reflection ?? null,
        completed_at: entry.completedAt ?? null,
      });
    }
  }
  if (dailyRows.length) {
    const { error } = await supabase
      .from("daily_logs")
      .upsert(dailyRows, { onConflict: "habit_id,date" });
    if (error) throw error;
  }
  if (moodRows.length) {
    const { error } = await supabase
      .from("mood_logs")
      .upsert(moodRows, { onConflict: "user_id,date" });
    if (error) throw error;
  }
  if (data.identity) {
    await supabase
      .from("profiles")
      .update({ identity_statement: data.identity })
      .eq("id", uid);
  }
  if (data.forgiveness_tokens) {
    await supabase.from("forgiveness_tokens").upsert(
      { user_id: uid, month: monthKey(), used: data.forgiveness_tokens.used },
      { onConflict: "user_id,month" },
    );
  }
}

export function useWeeklyReview() {
  const uid = useAuthStore((s) => s.session?.user.id);
  return useQuery({
    queryKey: keys.review(uid ?? "anon"),
    enabled: !!uid,
    queryFn: async (): Promise<ReviewRow | null> => {
      const { data, error } = await supabase
        .from("weekly_reviews")
        .select("*")
        .eq("week_of", weekOfKey())
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useSaveReview() {
  const uid = useAuthStore((s) => s.session?.user.id) ?? "anon";
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      content,
      source,
    }: {
      content: string;
      source: ReviewSource;
    }): Promise<ReviewRow> => {
      const { data, error } = await supabase
        .from("weekly_reviews")
        .upsert(
          {
            user_id: uid,
            week_of: weekOfKey(),
            content,
            source,
            generated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,week_of" },
        )
        .select("*")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      qc.setQueryData(keys.review(uid), data);
    },
  });
}

export function useDeleteHabit() {
  const uid = useAuthStore((s) => s.session?.user.id) ?? "anon";
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("habits").delete().eq("id", id);
      if (error) throw error;
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: keys.habits(uid) });
      const prev = qc.getQueryData<Habit[]>(keys.habits(uid)) ?? [];
      qc.setQueryData(
        keys.habits(uid),
        prev.filter((h) => h.id !== id),
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(keys.habits(uid), ctx.prev);
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: keys.habits(uid) });
    },
  });
}
