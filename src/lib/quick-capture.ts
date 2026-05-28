import type { Habit } from "./stats";
import { supabase } from "./supabase";

export interface ParsedCheckin {
  habit_id: string;
  completed: boolean;
  reflection?: string;
}
export interface QuickCaptureResult {
  checkins: ParsedCheckin[];
  mood: number | null;
}

/**
 * Sends a spoken transcript + the user's habits to the parse-quick-capture
 * edge function and returns structured check-ins to confirm before applying.
 */
export async function parseQuickCapture(
  transcript: string,
  habits: Habit[],
): Promise<QuickCaptureResult> {
  const { data, error } = await supabase.functions.invoke<QuickCaptureResult>(
    "parse-quick-capture",
    {
      body: {
        transcript,
        habits: habits.map((h) => ({ id: h.id, name: h.name })),
      },
    },
  );
  if (error) throw error;
  return {
    checkins: data?.checkins ?? [],
    mood: data?.mood ?? null,
  };
}
