import {
  CATEGORIES,
  computeMomentum,
  computeStreak,
  daysAgoKey,
  moodCompletionCorrelation,
  type Habit,
  type Logs,
} from "./stats";
import { supabase } from "./supabase";

/** Builds the Claude prompt (used by the Phase 8 edge function). */
export function buildReviewPrompt(
  habits: Habit[],
  logs: Logs,
  identity: string,
): string {
  const week: unknown[] = [];
  for (let i = 0; i < 7; i++) {
    const k = daysAgoKey(i);
    const log = logs[k] || { habits: {}, mood: null };
    const dayHabits = habits.map((h) => ({
      name: h.name,
      done: !!log.habits?.[h.id]?.completed,
      reflection: log.habits?.[h.id]?.reflection || null,
    }));
    week.push({ date: k, mood: log.mood ?? null, habits: dayHabits });
  }
  const stats = habits.map((h) => ({
    name: h.name,
    category: CATEGORIES[h.category]?.name || h.category,
    cue: h.cue,
    routine: h.routine,
    reward: h.reward,
    streak: computeStreak(h.id, logs),
    momentum30: computeMomentum(h.id, logs),
  }));
  return `You are an honest, direct, data-backed habit coach. No fluff. No cheerleading. Use the user's actual numbers.

Identity: "${identity}"

User habits & 30-day momentum:
${JSON.stringify(stats, null, 2)}

Last 7 days of logs (today first):
${JSON.stringify(week, null, 2)}

Write a Sunday evening weekly review with these 5 sections, in this exact order, using markdown headings:

## What's working
Name the strongest habit. Cite the exact completion count this week and any pattern you see in the data.

## At risk
Name the one habit most likely to be abandoned. Be direct — say what the data shows. No softening.

## Mood × habits
What does the data say about the link between mood ratings and completion this week? Be specific.

## This week's micro-challenge
One concrete, small experiment for the next 7 days. Tied to the at-risk habit. Must be achievable on the worst day.

## Wins
Call out 2–3 wins, including non-obvious ones (e.g. "showed up on a 2-mood day"). Quote reflection text if relevant.

Keep it under 350 words. Honest coach. No emojis.`;
}

/**
 * Asks the server-side Claude function for a review. Throws if the function
 * errors or the AI key isn't configured — callers fall back to buildLocalReview.
 */
export async function requestAiReview(
  habits: Habit[],
  logs: Logs,
  identity: string,
): Promise<string> {
  const prompt = buildReviewPrompt(habits, logs, identity);
  const { data, error } = await supabase.functions.invoke<{
    content?: string;
  }>("weekly-review", { body: { prompt } });
  if (error) throw error;
  const content = data?.content;
  if (!content) throw new Error("No content from AI.");
  return content;
}

/** Deterministic offline fallback — identical logic to the web reference. */
export function buildLocalReview(
  habits: Habit[],
  logs: Logs,
  _identity: string,
): string {
  if (!habits.length) {
    return `## Setup pending\nAdd 3–5 habits and check in for 7 days. Then I'll have data worth reviewing.`;
  }
  const weekStats = habits.map((h) => {
    let count = 0;
    const reflections: string[] = [];
    for (let i = 0; i < 7; i++) {
      const log = logs[daysAgoKey(i)];
      if (log?.habits?.[h.id]?.completed) count++;
      const r = log?.habits?.[h.id]?.reflection;
      if (r) reflections.push(r);
    }
    return {
      habit: h,
      count,
      momentum: computeMomentum(h.id, logs),
      streak: computeStreak(h.id, logs),
      reflections,
    };
  });
  const sorted = [...weekStats].sort((a, b) => b.count - a.count);
  const best = sorted[0];
  const worst = sorted[sorted.length - 1];
  const corr = moodCompletionCorrelation(habits, logs);

  let moodLine = "Not enough mood data to draw a clean signal yet.";
  if (corr.high !== null && corr.low !== null) {
    const diff = (corr.high - corr.low).toFixed(1);
    moodLine = `Avg mood on high-completion days: ${corr.high.toFixed(1)}/5 (n=${corr.highCount}). Avg on low-completion days: ${corr.low.toFixed(1)}/5 (n=${corr.lowCount}). Gap: ${diff}.`;
  } else if (corr.high !== null) {
    moodLine = `Avg mood on high-completion days: ${corr.high.toFixed(1)}/5. No low-completion days this window — solid.`;
  }

  const challenge = worst
    ? `This week, run **${worst.habit.name}** at the smallest possible version — even 2 minutes counts. Cue: "${worst.habit.cue || "stack it after an existing habit"}". Goal: 5 of 7 days. Don't optimize the habit; optimize showing up.`
    : `Pick your weakest habit and shrink it to 2 minutes for 7 days.`;

  const wins: string[] = [];
  weekStats.forEach((s) => {
    if (s.count >= 5)
      wins.push(`- ${s.habit.name}: ${s.count}/7 — that's habit-formation territory.`);
    if (s.reflections.length)
      wins.push(`- You wrote a reflection on ${s.habit.name}: "${s.reflections[0].slice(0, 80)}"`);
    if (s.streak >= 7)
      wins.push(`- ${s.habit.name} is on a ${s.streak}-day streak.`);
  });
  if (!wins.length)
    wins.push("- You opened the dashboard. Awareness precedes consistency.");

  return `## What's working
**${best.habit.name}** — ${best.count}/7 days this week, ${best.momentum}% on the 30-day window. ${best.streak >= 3 ? `Streak: ${best.streak} days.` : "Building momentum."} The data shows this one fits your routine.

## At risk
**${worst.habit.name}** — only ${worst.count}/7 this week. ${worst.momentum < 50 ? `30-day momentum: ${worst.momentum}%. ` : ""}Honest read: ${worst.count <= 1 ? "this is on track to be abandoned" : "this is the weakest link"}. Either redesign the cue or shrink the routine. Don't keep willpower-ing it.

## Mood × habits
${moodLine}

## This week's micro-challenge
${challenge}

## Wins
${wins.slice(0, 4).join("\n")}`;
}
