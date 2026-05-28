import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  Flame, Target, Brain, Zap, TrendingUp, TrendingDown, Award, Calendar,
  Plus, X, Edit3, Check, AlertTriangle, Shield, Sparkles, ChevronRight,
  Activity, BarChart3, Heart, Coffee, BookOpen, Dumbbell, Briefcase,
  Loader2, RefreshCw, Trash2, Info, Sun, Moon, Download, Upload, HardDrive
} from "lucide-react";

const LS_PREFIX = "habit_tracker_v1__";

/* =========================================================
   STORAGE LAYER — 3-tier: window.storage → localStorage → memory
   Plus export/import helpers so users always have a backup path.
   ========================================================= */
const memCache = new Map();
const STORAGE_KEYS = ["habits", "daily_logs", "identity", "weekly_reviews", "forgiveness_tokens"];

function hasWindowStorage() {
  return typeof window !== "undefined"
    && window.storage
    && typeof window.storage.get === "function"
    && typeof window.storage.set === "function";
}
function hasLocalStorage() {
  try {
    if (typeof window === "undefined" || !window.localStorage) return false;
    const probe = "__hab_probe__";
    window.localStorage.setItem(probe, "1");
    window.localStorage.removeItem(probe);
    return true;
  } catch (_) { return false; }
}

const Storage = {
  async get(key, fallback = null) {
    // 1) window.storage (Cowork-style runtime)
    try {
      if (hasWindowStorage()) {
        const v = await window.storage.get(key);
        if (v !== undefined && v !== null) return typeof v === "string" ? JSON.parse(v) : v;
      }
    } catch (_) {}
    // 2) localStorage (regular browser)
    try {
      if (hasLocalStorage()) {
        const raw = window.localStorage.getItem(LS_PREFIX + key);
        if (raw != null) return JSON.parse(raw);
      }
    } catch (_) {}
    // 3) in-memory (session-only)
    if (memCache.has(key)) return memCache.get(key);
    return fallback;
  },
  async set(key, value) {
    memCache.set(key, value);
    try {
      if (hasWindowStorage()) await window.storage.set(key, JSON.stringify(value));
    } catch (_) {}
    try {
      if (hasLocalStorage()) window.localStorage.setItem(LS_PREFIX + key, JSON.stringify(value));
    } catch (_) {}
  },
  async clearAll() {
    memCache.clear();
    try {
      if (hasLocalStorage()) {
        STORAGE_KEYS.forEach((k) => window.localStorage.removeItem(LS_PREFIX + k));
      }
    } catch (_) {}
    try {
      if (hasWindowStorage()) {
        for (const k of STORAGE_KEYS) await window.storage.set(k, null);
      }
    } catch (_) {}
  },
  describe() {
    if (hasWindowStorage()) return { tier: "window.storage", persistent: true };
    if (hasLocalStorage()) return { tier: "localStorage", persistent: true };
    return { tier: "memory", persistent: false };
  },
};

async function exportAllData() {
  const payload = { __schema: "habit_tracker_v1", exportedAt: new Date().toISOString() };
  for (const k of STORAGE_KEYS) payload[k] = await Storage.get(k, null);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `habit-tracker-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function importDataFromFile(file) {
  const text = await file.text();
  const data = JSON.parse(text);
  if (data.__schema !== "habit_tracker_v1") {
    throw new Error("This file isn't a habit tracker export.");
  }
  const result = {};
  for (const k of STORAGE_KEYS) {
    if (k in data) {
      await Storage.set(k, data[k]);
      result[k] = data[k];
    }
  }
  return result;
}

/* =========================================================
   DATE / TIME HELPERS
   ========================================================= */
const pad = (n) => String(n).padStart(2, "0");
const dateKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayKey = () => dateKey(new Date());
const daysAgoKey = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dateKey(d);
};
const monthKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const niceDate = (d = new Date()) =>
  d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
const isEvening = () => {
  const h = new Date().getHours();
  return h >= 18 || h < 4;
};

/* =========================================================
   STATS
   ========================================================= */
function computeStreak(habitId, logs) {
  let streak = 0;
  // allow today to be uncompleted without breaking streak; start counting from yesterday if today empty
  const todayDone = logs[todayKey()]?.habits?.[habitId]?.completed;
  let startOffset = todayDone ? 0 : 1;
  for (let i = startOffset; i < 365; i++) {
    const key = daysAgoKey(i);
    const log = logs[key];
    const done = log?.habits?.[habitId]?.completed;
    const forgiven = log?.habits?.[habitId]?.forgiven;
    if (done || forgiven) streak++;
    else break;
  }
  if (todayDone) {} // already counted
  return streak;
}

function computeMomentum(habitId, logs, days = 30) {
  let count = 0;
  for (let i = 0; i < days; i++) {
    const log = logs[daysAgoKey(i)];
    if (log?.habits?.[habitId]?.completed || log?.habits?.[habitId]?.forgiven) count++;
  }
  return Math.round((count / days) * 100);
}

function overallMomentum(habits, logs, days = 30) {
  if (!habits.length) return 0;
  const total = habits.reduce((s, h) => s + computeMomentum(h.id, logs, days), 0);
  return Math.round(total / habits.length);
}

function momentumSeries(habits, logs, days = 30) {
  // returns array of {dayOffset, pct} where day 0 = oldest, day (days-1) = today
  const series = [];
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
    series.push({ offset: i, pct: Math.round((done / habits.length) * 100), hasData: true });
  }
  return series;
}

function momentumTrend(habits, logs) {
  if (!habits.length) return 0;
  const recent = habits.reduce((s, h) => {
    let c = 0;
    for (let i = 0; i < 7; i++) {
      const log = logs[daysAgoKey(i)];
      if (log?.habits?.[h.id]?.completed) c++;
    }
    return s + c / 7;
  }, 0) / habits.length;
  const prior = habits.reduce((s, h) => {
    let c = 0;
    for (let i = 7; i < 14; i++) {
      const log = logs[daysAgoKey(i)];
      if (log?.habits?.[h.id]?.completed) c++;
    }
    return s + c / 7;
  }, 0) / habits.length;
  return recent - prior;
}

function missedYesterday(habitId, logs) {
  const y = logs[daysAgoKey(1)];
  if (!y) return false;
  const entry = y.habits?.[habitId];
  if (!entry) return true; // no record
  return !entry.completed && !entry.forgiven;
}

function identityCountThisWeek(habits, logs) {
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

function moodCompletionCorrelation(habits, logs) {
  // Returns avg mood on full-completion days vs partial/none days, last 30 days
  const fullDays = [];
  const lowDays = [];
  for (let i = 0; i < 30; i++) {
    const log = logs[daysAgoKey(i)];
    if (!log || typeof log.mood !== "number" || !habits.length) continue;
    let done = 0;
    habits.forEach((h) => { if (log.habits?.[h.id]?.completed) done++; });
    const ratio = done / habits.length;
    if (ratio >= 0.75) fullDays.push(log.mood);
    else if (ratio <= 0.25) lowDays.push(log.mood);
  }
  const avg = (a) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
  return { high: avg(fullDays), low: avg(lowDays), highCount: fullDays.length, lowCount: lowDays.length };
}

/* =========================================================
   EXAMPLES + CONSTANTS
   ========================================================= */
const CATEGORIES = {
  learning: { name: "Learning & Growth", icon: BookOpen, accent: "cyan" },
  work: { name: "Work & Productivity", icon: Briefcase, accent: "amber" },
};

const EXAMPLE_HABITS = [
  { name: "Read 10 pages", category: "learning", cue: "After morning coffee", routine: "Read non-fiction for 10 pages", reward: "Mark progress in book log" },
  { name: "Practice a new skill 20 min", category: "learning", cue: "Right after lunch", routine: "20 min focused practice (no phone)", reward: "Note one thing learned" },
  { name: "Watch 1 lesson", category: "learning", cue: "After dinner cleanup", routine: "Watch one course lesson + take 3 notes", reward: "Log on tracker" },
  { name: "Deep work block", category: "work", cue: "Sit at desk, water on table", routine: "90 min deep work, phone in drawer", reward: "Stretch + check off" },
  { name: "Inbox to zero", category: "work", cue: "End of work day", routine: "Process inbox until empty (max 20 min)", reward: "Close laptop with intent" },
  { name: "Plan tomorrow", category: "work", cue: "Before logging off", routine: "Write top 3 priorities for tomorrow", reward: "Phone-free evening" },
];

/* =========================================================
   AI REVIEW — Anthropic API with deterministic fallback
   ========================================================= */
function buildReviewPrompt(habits, logs, identity) {
  const week = [];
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
    cue: h.cue, routine: h.routine, reward: h.reward,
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

async function callClaudeAPI(prompt) {
  // Path 1: window.claude.complete (Anthropic-style sandbox)
  try {
    if (typeof window !== "undefined" && window.claude && typeof window.claude.complete === "function") {
      const out = await window.claude.complete(prompt);
      if (out && typeof out === "string") return out;
    }
  } catch (_) {}
  // Path 2: direct fetch (works if a proxy is set up; otherwise CORS will block)
  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
        "x-api-key": (typeof window !== "undefined" && window.ANTHROPIC_API_KEY) || "",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 1000,
        messages: [{ role: "user", content: prompt }],
      }),
    });
    if (r.ok) {
      const d = await r.json();
      const text = d?.content?.[0]?.text;
      if (text) return text;
    }
  } catch (_) {}
  return null;
}

function buildLocalReview(habits, logs, identity) {
  if (!habits.length) {
    return `## Setup pending\nAdd 3–5 habits and check in for 7 days. Then I'll have data worth reviewing.`;
  }
  const weekStats = habits.map((h) => {
    let count = 0;
    let reflections = [];
    for (let i = 0; i < 7; i++) {
      const log = logs[daysAgoKey(i)];
      if (log?.habits?.[h.id]?.completed) count++;
      if (log?.habits?.[h.id]?.reflection) reflections.push(log.habits[h.id].reflection);
    }
    return { habit: h, count, momentum: computeMomentum(h.id, logs), streak: computeStreak(h.id, logs), reflections };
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

  const wins = [];
  weekStats.forEach((s) => {
    if (s.count >= 5) wins.push(`- ${s.habit.name}: ${s.count}/7 — that's habit-formation territory.`);
    if (s.reflections.length) wins.push(`- You wrote a reflection on ${s.habit.name}: "${s.reflections[0].slice(0, 80)}"`);
    if (s.streak >= 7) wins.push(`- ${s.habit.name} is on a ${s.streak}-day streak.`);
  });
  if (!wins.length) wins.push("- You opened the dashboard. Awareness precedes consistency.");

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

/* =========================================================
   COMPONENTS
   ========================================================= */

const GRID_BG = {
  backgroundImage:
    "radial-gradient(ellipse at top left, rgba(6,182,212,0.10), transparent 50%), radial-gradient(ellipse at bottom right, rgba(251,191,36,0.06), transparent 50%), linear-gradient(180deg, #04060f 0%, #050818 100%)",
  backgroundAttachment: "fixed",
};

const GLASS = "backdrop-blur-xl bg-white/5 border border-white/10";
const GLASS_HOVER = "hover:bg-white/10 hover:border-cyan-400/30";

function GlowOrb({ className = "", color = "cyan" }) {
  const c = color === "amber" ? "rgba(251,191,36,0.25)" : "rgba(6,182,212,0.25)";
  return (
    <div
      className={`pointer-events-none absolute rounded-full blur-3xl ${className}`}
      style={{ background: `radial-gradient(circle, ${c} 0%, transparent 70%)` }}
    />
  );
}

function Card({ children, className = "", glow = false, glowColor = "cyan" }) {
  const glowStyle = glow
    ? glowColor === "amber"
      ? { boxShadow: "0 0 0 1px rgba(251,191,36,0.15), 0 8px 40px -8px rgba(251,191,36,0.25)" }
      : { boxShadow: "0 0 0 1px rgba(6,182,212,0.18), 0 8px 40px -8px rgba(6,182,212,0.30)" }
    : {};
  return (
    <div
      className={`relative rounded-2xl ${GLASS} ${className}`}
      style={glowStyle}
    >
      {children}
    </div>
  );
}

function NeonButton({ children, onClick, className = "", variant = "cyan", disabled = false, type = "button" }) {
  const variants = {
    cyan: "from-cyan-500/20 to-blue-500/10 border-cyan-400/40 text-cyan-200 hover:from-cyan-500/30 hover:to-blue-500/20 hover:border-cyan-300/60",
    amber: "from-amber-500/20 to-orange-500/10 border-amber-400/40 text-amber-200 hover:from-amber-500/30 hover:to-orange-500/20 hover:border-amber-300/60",
    ghost: "from-white/5 to-white/0 border-white/10 text-slate-300 hover:from-white/10 hover:border-white/20",
    danger: "from-rose-500/15 to-red-500/5 border-rose-400/30 text-rose-200 hover:from-rose-500/25 hover:border-rose-300/50",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`group relative inline-flex items-center justify-center gap-2 rounded-xl border bg-gradient-to-br px-4 py-2 text-sm font-medium tracking-wide transition-all duration-200 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

/* ---------- IDENTITY BAR ---------- */
function IdentityBar({ identity, setIdentity, momentum, trend, identityCount }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(identity);
  useEffect(() => setDraft(identity), [identity]);

  return (
    <Card className="p-5 sm:p-6 overflow-hidden" glow>
      <GlowOrb className="-top-20 -left-20 w-72 h-72" color="cyan" />
      <GlowOrb className="-bottom-20 -right-20 w-72 h-72" color="amber" />
      <div className="relative flex flex-col lg:flex-row gap-5 lg:items-center justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-cyan-300/70 mb-2">
            <Sparkles className="w-3 h-3" />
            <span>Who I'm becoming</span>
          </div>
          {editing ? (
            <div className="flex gap-2">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="flex-1 bg-black/30 border border-cyan-400/30 rounded-lg px-3 py-2 text-lg text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                placeholder="A person who..."
                maxLength={120}
                autoFocus
              />
              <NeonButton onClick={() => { setIdentity(draft.trim() || identity); setEditing(false); }}>
                <Check className="w-4 h-4" />
              </NeonButton>
              <NeonButton variant="ghost" onClick={() => { setDraft(identity); setEditing(false); }}>
                <X className="w-4 h-4" />
              </NeonButton>
            </div>
          ) : (
            <button
              onClick={() => setEditing(true)}
              className="group text-left w-full"
            >
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-light text-white tracking-tight leading-tight">
                <span className="bg-gradient-to-r from-white via-cyan-100 to-amber-100 bg-clip-text text-transparent">
                  {identity}
                </span>
                <Edit3 className="inline-block w-4 h-4 ml-3 text-slate-500 group-hover:text-cyan-300 transition" />
              </h1>
            </button>
          )}
          <div className="mt-2 text-sm text-slate-400">
            {niceDate()} <span className="mx-2 text-slate-700">|</span> You proved your identity{" "}
            <span className="text-amber-300 font-semibold">{identityCount}</span> times this week
          </div>
        </div>

        <div className="flex items-stretch gap-3">
          <div className="px-5 py-3 rounded-xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/10 to-blue-500/5">
            <div className="text-xs uppercase tracking-widest text-cyan-300/80">Momentum · 30d</div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-3xl font-semibold tabular-nums text-white">{momentum}</span>
              <span className="text-cyan-300 text-sm">%</span>
              {trend > 0.05 && <TrendingUp className="w-4 h-4 text-emerald-400" />}
              {trend < -0.05 && <TrendingDown className="w-4 h-4 text-rose-400" />}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

/* ---------- HABIT CARD ---------- */
function HabitRow({ habit, logs, onCheck, onUncheck, onEdit, onDelete, onReflect, onForgive, forgivenessLeft }) {
  const today = todayKey();
  const todayEntry = logs[today]?.habits?.[habit.id];
  const completed = !!todayEntry?.completed;
  const forgiven = !!todayEntry?.forgiven;
  const reflection = todayEntry?.reflection || "";
  const streak = computeStreak(habit.id, logs);
  const momentum = computeMomentum(habit.id, logs);
  const yesterdayMissed = missedYesterday(habit.id, logs);

  const cat = CATEGORIES[habit.category] || CATEGORIES.learning;
  const Icon = cat.icon;
  const accent = cat.accent;

  const [showReflect, setShowReflect] = useState(false);
  const [reflectDraft, setReflectDraft] = useState(reflection);
  useEffect(() => setReflectDraft(reflection), [reflection]);

  const colorMap = {
    cyan: { bg: "bg-cyan-500/10", border: "border-cyan-400/30", text: "text-cyan-300", ring: "ring-cyan-400/40" },
    amber: { bg: "bg-amber-500/10", border: "border-amber-400/30", text: "text-amber-300", ring: "ring-amber-400/40" },
  };
  const c = colorMap[accent];

  return (
    <div className={`group relative rounded-xl border ${c.border} ${c.bg} p-4 transition-all duration-200 hover:bg-white/10`}>
      <div className="flex items-start gap-3">
        <div className={`flex items-center justify-center w-10 h-10 rounded-lg border ${c.border} ${c.bg}`}>
          <Icon className={`w-5 h-5 ${c.text}`} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs uppercase tracking-widest text-slate-500">{cat.name}</div>
              <h3 className="text-base font-medium text-white truncate">{habit.name}</h3>
            </div>
            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition">
              <button onClick={() => onEdit(habit)} className="p-1.5 rounded-md hover:bg-white/10 text-slate-400 hover:text-white">
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button onClick={() => onDelete(habit.id)} className="p-1.5 rounded-md hover:bg-rose-500/20 text-slate-400 hover:text-rose-300">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5 text-slate-300">
              <Flame className={`w-3.5 h-3.5 ${streak > 0 ? "text-orange-400" : "text-slate-600"}`} />
              <span className="tabular-nums font-medium">{streak}</span>
              <span className="text-slate-500">day{streak === 1 ? "" : "s"}</span>
            </div>
            <div className="flex items-center gap-1.5 text-slate-300">
              <Activity className={`w-3.5 h-3.5 ${c.text}`} />
              <span className="tabular-nums font-medium">{momentum}%</span>
              <span className="text-slate-500">30d</span>
            </div>
            {yesterdayMissed && !completed && !forgiven && (
              <div className="flex items-center gap-1 text-amber-300/90 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-400/20">
                <AlertTriangle className="w-3 h-3" />
                <span className="text-xs">Don't miss twice</span>
              </div>
            )}
          </div>

          {(habit.cue || habit.routine || habit.reward) && (
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-1 text-xs text-slate-400">
              {habit.cue && <div><span className="text-slate-500">Cue · </span>{habit.cue}</div>}
              {habit.routine && <div><span className="text-slate-500">Routine · </span>{habit.routine}</div>}
              {habit.reward && <div><span className="text-slate-500">Reward · </span>{habit.reward}</div>}
            </div>
          )}

          <div className="mt-3 flex items-center gap-2">
            {!completed && !forgiven && (
              <NeonButton onClick={() => onCheck(habit.id)} variant={accent} className="!py-1.5">
                <Check className="w-4 h-4" />
                <span>Done today</span>
              </NeonButton>
            )}
            {completed && (
              <button
                onClick={() => onUncheck(habit.id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border ${c.border} ${c.bg} text-sm ${c.text}`}
              >
                <Check className="w-4 h-4" />
                <span>Logged · tap to undo</span>
              </button>
            )}
            {forgiven && !completed && (
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-purple-400/30 bg-purple-500/10 text-sm text-purple-200">
                <Shield className="w-4 h-4" />
                <span>Forgiveness used</span>
              </div>
            )}
            {!completed && !forgiven && yesterdayMissed && forgivenessLeft > 0 && (
              <button
                onClick={() => onForgive(habit.id)}
                className="inline-flex items-center gap-1.5 px-2 py-1.5 rounded-xl border border-purple-400/30 bg-purple-500/5 text-xs text-purple-200 hover:bg-purple-500/15"
                title="Use a forgiveness token to protect your streak"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Forgive</span>
              </button>
            )}
            <button
              onClick={() => setShowReflect((s) => !s)}
              className="ml-auto text-xs text-slate-400 hover:text-cyan-300 inline-flex items-center gap-1"
            >
              <Edit3 className="w-3 h-3" />
              {reflection ? "Edit reflection" : "Reflect"}
            </button>
          </div>

          {showReflect && (
            <div className="mt-2 flex gap-2">
              <input
                value={reflectDraft}
                onChange={(e) => setReflectDraft(e.target.value)}
                placeholder="One sentence about how this went…"
                className="flex-1 bg-black/30 border border-white/10 rounded-lg px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/40"
                maxLength={160}
              />
              <NeonButton variant="ghost" onClick={() => { onReflect(habit.id, reflectDraft); setShowReflect(false); }} className="!py-1.5 !text-xs">
                Save
              </NeonButton>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------- ADD/EDIT HABIT MODAL ---------- */
function HabitModal({ open, onClose, onSave, editing, habitCount }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("learning");
  const [cue, setCue] = useState("");
  const [routine, setRoutine] = useState("");
  const [reward, setReward] = useState("");

  useEffect(() => {
    if (editing) {
      setName(editing.name); setCategory(editing.category);
      setCue(editing.cue || ""); setRoutine(editing.routine || ""); setReward(editing.reward || "");
    } else {
      setName(""); setCategory("learning"); setCue(""); setRoutine(""); setReward("");
    }
  }, [editing, open]);

  if (!open) return null;
  const overLimit = !editing && habitCount >= 5;

  const fillExample = (ex) => {
    setName(ex.name); setCategory(ex.category);
    setCue(ex.cue); setRoutine(ex.routine); setReward(ex.reward);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-md" onClick={onClose}>
      <div
        className={`w-full sm:max-w-2xl ${GLASS} rounded-t-2xl sm:rounded-2xl border-cyan-400/20 overflow-y-auto`}
        style={{ maxHeight: "92vh", boxShadow: "0 0 0 1px rgba(6,182,212,0.2), 0 20px 80px -20px rgba(6,182,212,0.4)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between p-5 border-b border-white/10 bg-slate-950/80 backdrop-blur-xl rounded-t-2xl">
          <div>
            <h2 className="text-xl font-medium text-white">{editing ? "Edit habit" : "New habit"}</h2>
            <p className="text-xs text-slate-400 mt-0.5">Cue → Routine → Reward keeps it sticky.</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {overLimit && (
            <div className="flex gap-3 p-3 rounded-xl border border-rose-400/30 bg-rose-500/10 text-rose-200 text-sm">
              <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
              <div>
                <div className="font-medium">5 habit limit reached</div>
                <div className="text-rose-200/80 text-xs mt-1">
                  Research is clear: 3–5 habits is the sweet spot for beginners. Adding a 6th tanks adherence on all of them. Master what you have first.
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="text-xs uppercase tracking-widest text-slate-400">Name</label>
            <input
              value={name} onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Read 10 pages"
              className="mt-1 w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/40"
            />
          </div>

          <div>
            <label className="text-xs uppercase tracking-widest text-slate-400">Category</label>
            <div className="mt-1 grid grid-cols-2 gap-2">
              {Object.entries(CATEGORIES).map(([k, v]) => {
                const I = v.icon;
                const active = category === k;
                const accent = v.accent;
                return (
                  <button
                    key={k}
                    onClick={() => setCategory(k)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border transition ${
                      active
                        ? accent === "cyan"
                          ? "bg-cyan-500/15 border-cyan-400/50 text-cyan-200"
                          : "bg-amber-500/15 border-amber-400/50 text-amber-200"
                        : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                    }`}
                  >
                    <I className="w-4 h-4" />
                    <span className="text-sm">{v.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            <Field label="Cue · the trigger" value={cue} onChange={setCue} placeholder="After morning coffee…" />
            <Field label="Routine · the action" value={routine} onChange={setRoutine} placeholder="20 min focused practice" />
            <Field label="Reward · the payoff" value={reward} onChange={setReward} placeholder="Mark progress, then break" />
          </div>

          {!editing && (
            <div className="pt-2">
              <div className="text-xs uppercase tracking-widest text-slate-400 mb-2">Examples for beginners</div>
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_HABITS.map((ex, i) => {
                  const v = CATEGORIES[ex.category];
                  const accent = v.accent;
                  return (
                    <button
                      key={i}
                      onClick={() => fillExample(ex)}
                      className={`text-xs px-2.5 py-1.5 rounded-lg border ${
                        accent === "cyan"
                          ? "border-cyan-400/20 bg-cyan-500/5 text-cyan-200/80 hover:bg-cyan-500/10"
                          : "border-amber-400/20 bg-amber-500/5 text-amber-200/80 hover:bg-amber-500/10"
                      }`}
                    >
                      {ex.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <NeonButton variant="ghost" onClick={onClose} className="flex-1">Cancel</NeonButton>
            <NeonButton
              onClick={() => name.trim() && !overLimit && onSave({ name: name.trim(), category, cue: cue.trim(), routine: routine.trim(), reward: reward.trim() })}
              disabled={!name.trim() || overLimit}
              className="flex-1"
            >
              {editing ? "Save changes" : "Create habit"}
            </NeonButton>
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder }) {
  return (
    <div>
      <label className="text-xs uppercase tracking-widest text-slate-400">{label}</label>
      <input
        value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-1 w-full bg-black/30 border border-white/10 rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400/40 text-sm"
      />
    </div>
  );
}

/* ---------- MOMENTUM CHART (smooth SVG curve) ---------- */
function MomentumChart({ habits, logs }) {
  const series = useMemo(() => momentumSeries(habits, logs, 30), [habits, logs]);
  const w = 600, h = 160, pad = 12;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  const points = series.map((s, i) => {
    const x = pad + (i / (series.length - 1)) * innerW;
    const y = pad + innerH - (s.pct / 100) * innerH;
    return { x, y, pct: s.pct };
  });

  // smooth path using cardinal-like
  const path = points.length
    ? points.reduce((acc, p, i) => {
        if (i === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
        const prev = points[i - 1];
        const cx = (prev.x + p.x) / 2;
        return `${acc} Q ${cx.toFixed(1)} ${prev.y.toFixed(1)}, ${cx.toFixed(1)} ${((prev.y + p.y) / 2).toFixed(1)} T ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      }, "")
    : "";

  const fillPath = path
    ? `${path} L ${points[points.length - 1].x.toFixed(1)} ${(pad + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(pad + innerH).toFixed(1)} Z`
    : "";

  const last = points[points.length - 1];

  return (
    <Card className="p-5" glow>
      <GlowOrb className="-top-16 -right-16 w-56 h-56" color="cyan" />
      <div className="relative flex items-center justify-between mb-3">
        <div>
          <div className="text-xs uppercase tracking-widest text-cyan-300/70">Momentum curve</div>
          <h3 className="text-lg text-white font-medium">30-day completion</h3>
        </div>
        <div className="text-xs text-slate-400">Today · <span className="text-cyan-200 tabular-nums font-medium">{last ? `${last.pct}%` : "—"}</span></div>
      </div>
      <div className="relative">
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-40 sm:h-48">
          <defs>
            <linearGradient id="mFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="rgba(6,182,212,0.45)" />
              <stop offset="100%" stopColor="rgba(6,182,212,0)" />
            </linearGradient>
            <linearGradient id="mStroke" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="#06b6d4" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
          </defs>
          {/* gridlines */}
          {[0, 25, 50, 75, 100].map((v) => {
            const y = pad + innerH - (v / 100) * innerH;
            return (
              <g key={v}>
                <line x1={pad} x2={pad + innerW} y1={y} y2={y} stroke="rgba(255,255,255,0.05)" strokeDasharray="2 4" />
                <text x={pad + innerW + 2} y={y + 3} fill="rgba(255,255,255,0.25)" fontSize="9">{v}</text>
              </g>
            );
          })}
          {fillPath && <path d={fillPath} fill="url(#mFill)" />}
          {path && <path d={path} fill="none" stroke="url(#mStroke)" strokeWidth="2.5" strokeLinecap="round" />}
          {last && (
            <g>
              <circle cx={last.x} cy={last.y} r="6" fill="rgba(6,182,212,0.2)" />
              <circle cx={last.x} cy={last.y} r="3" fill="#22d3ee" />
            </g>
          )}
        </svg>
        <div className="flex justify-between text-xs text-slate-500 mt-1">
          <span>30d ago</span>
          <span>15d</span>
          <span>Today</span>
        </div>
      </div>
    </Card>
  );
}

/* ---------- MOOD HEATMAP ---------- */
function MoodHeatmap({ logs }) {
  // last 28 days, 4 rows x 7 cols
  const cells = [];
  for (let i = 27; i >= 0; i--) cells.push({ key: daysAgoKey(i), log: logs[daysAgoKey(i)] });

  const moodColor = (m) => {
    if (m == null) return "rgba(255,255,255,0.04)";
    const map = {
      1: "rgba(244,63,94,0.55)",
      2: "rgba(251,146,60,0.55)",
      3: "rgba(250,204,21,0.55)",
      4: "rgba(34,211,238,0.6)",
      5: "rgba(52,211,153,0.7)",
    };
    return map[m] || "rgba(255,255,255,0.05)";
  };

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-xs uppercase tracking-widest text-amber-300/70">Mood heatmap</div>
          <h3 className="text-lg text-white font-medium">Last 28 days</h3>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <span>low</span>
          {[1, 2, 3, 4, 5].map((m) => (
            <div key={m} className="w-3 h-3 rounded" style={{ background: moodColor(m) }} />
          ))}
          <span>high</span>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((c, i) => (
          <div
            key={c.key}
            className="relative aspect-square rounded-md border border-white/5 transition-transform hover:scale-110"
            style={{ background: moodColor(c.log?.mood) }}
            title={`${c.key}${c.log?.mood ? ` · mood ${c.log.mood}/5` : " · no log"}`}
          />
        ))}
      </div>
    </Card>
  );
}

/* ---------- DAILY MOOD ---------- */
function MoodPicker({ mood, setMood }) {
  const labels = { 1: "Drained", 2: "Low", 3: "OK", 4: "Good", 5: "Charged" };
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs uppercase tracking-widest text-slate-400">Today's energy</div>
          <div className="text-sm text-slate-300">{mood ? labels[mood] : "Tap to log"}</div>
        </div>
        <div className="flex gap-1">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              onClick={() => setMood(n)}
              className={`w-9 h-9 rounded-lg border text-sm font-medium transition tabular-nums ${
                mood === n
                  ? "bg-cyan-500/20 border-cyan-400/60 text-cyan-100"
                  : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}

/* ---------- AI WEEKLY REVIEW ---------- */
function MarkdownLite({ text }) {
  // very small md renderer: ## headings, **bold**
  const parts = text.split(/\n/);
  return (
    <div className="space-y-2 text-sm text-slate-200 leading-relaxed">
      {parts.map((line, i) => {
        if (line.startsWith("## ")) {
          return <h4 key={i} className="text-xs uppercase tracking-widest text-cyan-300 mt-3 first:mt-0">{line.slice(3)}</h4>;
        }
        if (line.startsWith("- ")) {
          return <div key={i} className="flex gap-2 text-slate-300"><span className="text-cyan-400">›</span><span>{renderBold(line.slice(2))}</span></div>;
        }
        if (!line.trim()) return <div key={i} className="h-1" />;
        return <p key={i}>{renderBold(line)}</p>;
      })}
    </div>
  );
}
function renderBold(s) {
  const out = [];
  let rest = s, key = 0;
  while (rest.length) {
    const m = rest.match(/\*\*(.+?)\*\*/);
    if (!m) { out.push(<span key={key++}>{rest}</span>); break; }
    const idx = m.index;
    if (idx > 0) out.push(<span key={key++}>{rest.slice(0, idx)}</span>);
    out.push(<strong key={key++} className="text-white font-semibold">{m[1]}</strong>);
    rest = rest.slice(idx + m[0].length);
  }
  return out;
}

function WeeklyReviewCard({ habits, logs, identity, review, setReview }) {
  const [loading, setLoading] = useState(false);
  const [source, setSource] = useState(review?.source || null);

  const generate = async () => {
    setLoading(true);
    const prompt = buildReviewPrompt(habits, logs, identity);
    let text = await callClaudeAPI(prompt);
    let src = "ai";
    if (!text) { text = buildLocalReview(habits, logs, identity); src = "local"; }
    const next = { content: text, generatedAt: new Date().toISOString(), source: src };
    setReview(next);
    setSource(src);
    setLoading(false);
  };

  const challenge = useMemo(() => {
    if (!review?.content) return null;
    const m = review.content.match(/## This week's micro-challenge\s*([\s\S]*?)(?=\n##|$)/);
    return m ? m[1].trim() : null;
  }, [review]);

  const isSunday = new Date().getDay() === 0;

  return (
    <Card className="p-5" glow glowColor="amber">
      <GlowOrb className="-top-20 -right-10 w-56 h-56" color="amber" />
      <div className="relative flex items-center justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-amber-300/80">
            <Brain className="w-3 h-3" />
            <span>Weekly AI review</span>
          </div>
          <h3 className="text-lg text-white font-medium">
            Honest coach
            {isSunday && <span className="ml-2 text-xs text-amber-300">· Sunday auto-review</span>}
          </h3>
        </div>
        <NeonButton variant="amber" onClick={generate} disabled={loading || habits.length === 0} className="!py-1.5 !text-xs">
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
          <span>{review ? "Regenerate" : "Generate"}</span>
        </NeonButton>
      </div>

      {!review && !loading && (
        <div className="text-sm text-slate-400">
          {habits.length === 0
            ? "Add a few habits and check in for a few days, then generate your first review."
            : "Click Generate. The review uses your real numbers — no cheerleading."}
        </div>
      )}

      {loading && (
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin text-amber-300" />
          <span>Reading your data…</span>
        </div>
      )}

      {review && !loading && (
        <>
          <MarkdownLite text={review.content} />
          <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-500">
            <span>{new Date(review.generatedAt).toLocaleString()}</span>
            <span className="uppercase tracking-widest">
              {source === "ai" ? "Claude · sonnet-4" : "Local fallback"}
            </span>
          </div>

          {challenge && (
            <div className="mt-4 p-3 rounded-xl border border-cyan-400/30 bg-gradient-to-br from-cyan-500/10 to-transparent">
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-cyan-300/80">
                <Target className="w-3 h-3" />
                <span>Upcoming micro-challenge</span>
              </div>
              <div className="text-sm text-cyan-100 mt-1">{challenge.replace(/\*\*/g, "")}</div>
            </div>
          )}
        </>
      )}
    </Card>
  );
}

/* ---------- FOOTER : forgiveness + load ---------- */
function FooterBar({ habits, forgivenessUsed }) {
  const tokensLeft = Math.max(0, 2 - forgivenessUsed);
  const count = habits.length;

  let loadStatus = { label: "Empty", color: "slate", note: "Add 3 habits to start." };
  if (count >= 1 && count <= 2) loadStatus = { label: "Light", color: "cyan", note: "Add 1–2 more for compound effect." };
  else if (count >= 3 && count <= 5) loadStatus = { label: "Optimal", color: "emerald", note: "Science-backed sweet spot. Hold this load." };
  else if (count > 5) loadStatus = { label: "Overloaded", color: "rose", note: "Too many habits dilute consistency. Cut back." };

  const colorMap = {
    slate: "text-slate-400 bg-slate-500/10 border-slate-500/30",
    cyan: "text-cyan-300 bg-cyan-500/10 border-cyan-400/30",
    emerald: "text-emerald-300 bg-emerald-500/10 border-emerald-400/30",
    rose: "text-rose-300 bg-rose-500/10 border-rose-400/30",
  };

  return (
    <Card className="p-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Forgiveness */}
        <div className="flex items-start gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg border border-purple-400/30 bg-purple-500/10">
            <Shield className="w-5 h-5 text-purple-300" />
          </div>
          <div className="flex-1">
            <div className="flex items-baseline justify-between">
              <div className="text-xs uppercase tracking-widest text-purple-300/80">Forgiveness tokens</div>
              <div className="tabular-nums text-sm">
                <span className="text-purple-200 font-medium">{tokensLeft}</span>
                <span className="text-slate-500"> / 2 this month</span>
              </div>
            </div>
            <div className="mt-1.5 flex gap-1.5">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className={`h-2 flex-1 rounded-full ${
                    i < tokensLeft ? "bg-gradient-to-r from-purple-400 to-fuchsia-400" : "bg-white/5"
                  }`}
                />
              ))}
            </div>
            <div className="text-xs text-slate-500 mt-1.5">Protect your streak intentionally — not when you're spiraling.</div>
          </div>
        </div>

        {/* Habit load */}
        <div className="flex items-start gap-3">
          <div className={`flex items-center justify-center w-10 h-10 rounded-lg border ${colorMap[loadStatus.color]}`}>
            <BarChart3 className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <div className="flex items-baseline justify-between">
              <div className="text-xs uppercase tracking-widest text-slate-400">Cognitive load</div>
              <div className="tabular-nums text-sm text-white">
                <span className="font-medium">{count}</span>
                <span className="text-slate-500"> / 5 habits</span>
              </div>
            </div>
            <div className="mt-1.5 flex gap-1">
              {[0, 1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className={`h-2 flex-1 rounded-full ${
                    i < count
                      ? count > 5
                        ? "bg-rose-400"
                        : count >= 3
                        ? "bg-gradient-to-r from-cyan-400 to-emerald-400"
                        : "bg-cyan-400"
                      : "bg-white/5"
                  }`}
                />
              ))}
            </div>
            <div className="text-xs text-slate-500 mt-1.5">
              <span className={`uppercase tracking-widest text-xs ${
                loadStatus.color === "rose" ? "text-rose-300" :
                loadStatus.color === "emerald" ? "text-emerald-300" :
                loadStatus.color === "cyan" ? "text-cyan-300" : "text-slate-400"
              }`}>{loadStatus.label}</span>{" "}
              · {loadStatus.note}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

/* ---------- BEGINNER TIP ---------- */
function BeginnerTip({ habitCount }) {
  if (habitCount >= 3 && habitCount <= 5) return null;
  return (
    <Card className="p-4">
      <div className="flex gap-3">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-400/30 flex-shrink-0">
          <Info className="w-4 h-4 text-cyan-300" />
        </div>
        <div className="text-xs text-slate-300 leading-relaxed">
          <span className="text-cyan-200 font-medium">Beginner tip · </span>
          {habitCount === 0 && "Start with one habit you'd want to do even on a bad day. Add a second only after week one feels automatic."}
          {habitCount === 1 && "Hold this for a week before adding more. Identity, not output, is the goal."}
          {habitCount === 2 && "One more brings you into the 3-habit zone where compounding starts to show."}
          {habitCount > 5 && "Beyond 5 habits, willpower fragments and adherence collapses across all of them. Consolidate."}
        </div>
      </div>
    </Card>
  );
}

/* =========================================================
   MAIN COMPONENT
   ========================================================= */
export default function HabitTracker() {
  const [hydrated, setHydrated] = useState(false);
  const [habits, setHabits] = useState([]);
  const [logs, setLogs] = useState({});
  const [identity, setIdentityState] = useState("Someone who shows up daily for the work that matters.");
  const [review, setReviewState] = useState(null);
  const [forgiveness, setForgivenessState] = useState({ month: monthKey(), used: 0 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState(null);

  // Hydrate
  useEffect(() => {
    (async () => {
      const h = await Storage.get("habits", []);
      const l = await Storage.get("daily_logs", {});
      const id = await Storage.get("identity", "Someone who shows up daily for the work that matters.");
      const r = await Storage.get("weekly_reviews", null);
      const f = await Storage.get("forgiveness_tokens", { month: monthKey(), used: 0 });
      setHabits(Array.isArray(h) ? h : []);
      setLogs(l && typeof l === "object" ? l : {});
      setIdentityState(id || "Someone who shows up daily for the work that matters.");
      setReviewState(r);
      // reset forgiveness if month changed
      if (!f || f.month !== monthKey()) setForgivenessState({ month: monthKey(), used: 0 });
      else setForgivenessState(f);
      setHydrated(true);
    })();
  }, []);

  // Persist wrappers
  const persistHabits = (next) => { setHabits(next); Storage.set("habits", next); };
  const persistLogs = (next) => { setLogs(next); Storage.set("daily_logs", next); };
  const setIdentity = (v) => { setIdentityState(v); Storage.set("identity", v); };
  const setReview = (v) => { setReviewState(v); Storage.set("weekly_reviews", v); };
  const setForgiveness = (v) => { setForgivenessState(v); Storage.set("forgiveness_tokens", v); };

  const upsertHabit = (data) => {
    if (editingHabit) {
      const next = habits.map((h) => (h.id === editingHabit.id ? { ...h, ...data } : h));
      persistHabits(next);
    } else {
      if (habits.length >= 5) return;
      const next = [...habits, { id: `h_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, createdAt: new Date().toISOString(), ...data }];
      persistHabits(next);
    }
    setModalOpen(false);
    setEditingHabit(null);
  };

  const deleteHabit = (id) => {
    if (!confirm("Delete this habit and its history?")) return;
    persistHabits(habits.filter((h) => h.id !== id));
  };

  const checkHabit = (id) => {
    const k = todayKey();
    const day = logs[k] || { habits: {}, mood: null };
    day.habits = { ...day.habits, [id]: { ...(day.habits?.[id] || {}), completed: true, forgiven: false, completedAt: new Date().toISOString() } };
    persistLogs({ ...logs, [k]: day });
  };
  const uncheckHabit = (id) => {
    const k = todayKey();
    const day = logs[k] || { habits: {}, mood: null };
    if (day.habits?.[id]) {
      const { completed, completedAt, ...rest } = day.habits[id];
      day.habits = { ...day.habits, [id]: { ...rest, completed: false } };
    }
    persistLogs({ ...logs, [k]: day });
  };
  const reflectHabit = (id, text) => {
    const k = todayKey();
    const day = logs[k] || { habits: {}, mood: null };
    day.habits = { ...day.habits, [id]: { ...(day.habits?.[id] || {}), reflection: text } };
    persistLogs({ ...logs, [k]: day });
  };
  const setMood = (n) => {
    const k = todayKey();
    const day = logs[k] || { habits: {}, mood: null };
    day.mood = n;
    persistLogs({ ...logs, [k]: day });
  };
  const useForgiveness = (id) => {
    if (forgiveness.used >= 2) return;
    const yk = daysAgoKey(1);
    const day = logs[yk] || { habits: {}, mood: null };
    day.habits = { ...day.habits, [id]: { ...(day.habits?.[id] || {}), forgiven: true, forgivenAt: new Date().toISOString() } };
    persistLogs({ ...logs, [yk]: day });
    setForgiveness({ ...forgiveness, used: forgiveness.used + 1 });
  };

  const todayMood = logs[todayKey()]?.mood ?? null;
  const momentum = useMemo(() => overallMomentum(habits, logs), [habits, logs]);
  const trend = useMemo(() => momentumTrend(habits, logs), [habits, logs]);
  const idCount = useMemo(() => identityCountThisWeek(habits, logs), [habits, logs]);

  const completedToday = habits.filter((h) => logs[todayKey()]?.habits?.[h.id]?.completed).length;

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400" style={GRID_BG}>
        <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading dashboard…
      </div>
    );
  }

  return (
    <div className="min-h-screen text-white" style={GRID_BG}>
      <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-5">

        {/* TOP BAR */}
        <IdentityBar
          identity={identity}
          setIdentity={setIdentity}
          momentum={momentum}
          trend={trend}
          identityCount={idCount}
        />

        {/* MAIN GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT — HABITS */}
          <div className="lg:col-span-4 space-y-4">
            <Card className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-cyan-300/70">
                    {isEvening() ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
                    <span>{isEvening() ? "Evening check-in" : "Today"}</span>
                  </div>
                  <h2 className="text-lg font-medium text-white">
                    {completedToday}/{habits.length || "—"} done
                  </h2>
                </div>
                <NeonButton onClick={() => { setEditingHabit(null); setModalOpen(true); }} className="!py-1.5 !text-xs">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Habit</span>
                </NeonButton>
              </div>

              {habits.length === 0 ? (
                <div className="text-center py-8">
                  <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl border border-cyan-400/30 bg-cyan-500/10 mb-3">
                    <Target className="w-6 h-6 text-cyan-300" />
                  </div>
                  <div className="text-sm text-slate-300">Start with 1–3 habits.</div>
                  <div className="text-xs text-slate-500 mt-1">Pick something you'd want to do even on a bad day.</div>
                  <NeonButton onClick={() => setModalOpen(true)} className="mt-4">
                    <Plus className="w-4 h-4" />
                    <span>Add your first habit</span>
                  </NeonButton>
                </div>
              ) : (
                <div className="space-y-3">
                  {habits.map((h) => (
                    <HabitRow
                      key={h.id}
                      habit={h}
                      logs={logs}
                      onCheck={checkHabit}
                      onUncheck={uncheckHabit}
                      onEdit={(habit) => { setEditingHabit(habit); setModalOpen(true); }}
                      onDelete={deleteHabit}
                      onReflect={reflectHabit}
                      onForgive={useForgiveness}
                      forgivenessLeft={Math.max(0, 2 - forgiveness.used)}
                    />
                  ))}
                </div>
              )}
            </Card>

            <BeginnerTip habitCount={habits.length} />
          </div>

          {/* CENTER — CHARTS */}
          <div className="lg:col-span-5 space-y-4">
            <MomentumChart habits={habits} logs={logs} />
            <MoodHeatmap logs={logs} />
            <MoodPicker mood={todayMood} setMood={setMood} />
          </div>

          {/* RIGHT — AI REVIEW */}
          <div className="lg:col-span-3 space-y-4">
            <WeeklyReviewCard
              habits={habits}
              logs={logs}
              identity={identity}
              review={review}
              setReview={setReview}
            />

            {/* Quick stats */}
            <Card className="p-4">
              <div className="text-xs uppercase tracking-widest text-slate-400 mb-3">This week</div>
              <div className="grid grid-cols-2 gap-3">
                <Stat label="Identity proofs" value={idCount} icon={Award} accent="amber" />
                <Stat label="Best streak" value={habits.length ? Math.max(0, ...habits.map((h) => computeStreak(h.id, logs))) : 0} icon={Flame} accent="cyan" suffix="d" />
                <Stat label="30d momentum" value={momentum} icon={Zap} accent="cyan" suffix="%" />
                <Stat label="Habits active" value={habits.length} icon={Target} accent="amber" />
              </div>
            </Card>
          </div>
        </div>

        {/* FOOTER */}
        <FooterBar habits={habits} forgivenessUsed={forgiveness.used} />

        <DataPersistencePanel
          onImported={async () => {
            // re-read from Storage so React state matches what was just imported
            const h = await Storage.get("habits", []);
            const l = await Storage.get("daily_logs", {});
            const id = await Storage.get("identity", identity);
            const r = await Storage.get("weekly_reviews", null);
            const f = await Storage.get("forgiveness_tokens", { month: monthKey(), used: 0 });
            setHabits(Array.isArray(h) ? h : []);
            setLogs(l && typeof l === "object" ? l : {});
            setIdentityState(id);
            setReviewState(r);
            setForgivenessState(f);
          }}
          onCleared={async () => {
            await Storage.clearAll();
            setHabits([]); setLogs({}); setReviewState(null);
            setForgivenessState({ month: monthKey(), used: 0 });
          }}
        />
      </div>

      <HabitModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditingHabit(null); }}
        onSave={upsertHabit}
        editing={editingHabit}
        habitCount={habits.length}
      />
    </div>
  );
}

/* ---------- DATA PERSISTENCE PANEL ---------- */
function DataPersistencePanel({ onImported, onCleared }) {
  const fileRef = useRef(null);
  const [status, setStatus] = useState(null);
  const [info] = useState(() => Storage.describe());

  const handleExport = async () => {
    try {
      await exportAllData();
      setStatus({ type: "ok", text: "Backup downloaded." });
    } catch (e) {
      setStatus({ type: "err", text: "Export failed." });
    }
    setTimeout(() => setStatus(null), 3000);
  };

  const handleImportClick = () => fileRef.current && fileRef.current.click();

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      await importDataFromFile(file);
      await onImported?.();
      setStatus({ type: "ok", text: "Data restored." });
    } catch (err) {
      setStatus({ type: "err", text: err.message || "Import failed." });
    }
    setTimeout(() => setStatus(null), 3500);
  };

  const handleClear = async () => {
    if (!confirm("Erase all habit data? This can't be undone unless you exported a backup.")) return;
    await onCleared?.();
    setStatus({ type: "ok", text: "All data cleared." });
    setTimeout(() => setStatus(null), 3000);
  };

  const tierLabel = {
    "window.storage": "Cowork storage",
    localStorage: "Browser storage",
    memory: "In-memory only",
  }[info.tier];

  const tierColor = info.persistent
    ? "text-emerald-300 border-emerald-400/30 bg-emerald-500/10"
    : "text-amber-300 border-amber-400/30 bg-amber-500/10";

  return (
    <Card className="p-4">
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg border border-cyan-400/30 bg-cyan-500/10 flex-shrink-0">
            <HardDrive className="w-5 h-5 text-cyan-300" />
          </div>
          <div className="min-w-0">
            <div className="text-xs uppercase tracking-widest text-slate-400">Data persistence</div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-xs ${tierColor}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${info.persistent ? "bg-emerald-400" : "bg-amber-400"}`} />
                {tierLabel}
              </span>
              <span className="text-xs text-slate-500">
                {info.persistent
                  ? "Auto-saves on every change."
                  : "This session only — export to keep your data."}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <NeonButton onClick={handleExport} variant="cyan" className="!py-1.5 !text-xs">
            <Download className="w-3.5 h-3.5" />
            <span>Export backup</span>
          </NeonButton>
          <NeonButton onClick={handleImportClick} variant="ghost" className="!py-1.5 !text-xs">
            <Upload className="w-3.5 h-3.5" />
            <span>Import</span>
          </NeonButton>
          <NeonButton onClick={handleClear} variant="danger" className="!py-1.5 !text-xs">
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reset</span>
          </NeonButton>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFile}
            className="hidden"
          />
        </div>
      </div>

      {status && (
        <div className={`mt-3 text-xs px-3 py-2 rounded-lg border ${
          status.type === "ok"
            ? "bg-emerald-500/10 border-emerald-400/30 text-emerald-200"
            : "bg-rose-500/10 border-rose-400/30 text-rose-200"
        }`}>
          {status.text}
        </div>
      )}
    </Card>
  );
}

function Stat({ label, value, icon: Icon, accent, suffix = "" }) {
  const c = accent === "amber"
    ? "border-amber-400/20 bg-amber-500/5 text-amber-300"
    : "border-cyan-400/20 bg-cyan-500/5 text-cyan-300";
  return (
    <div className={`rounded-xl border p-3 ${c}`}>
      <div className="flex items-center justify-between">
        <Icon className="w-3.5 h-3.5 opacity-70" />
        <div className="text-2xl tabular-nums font-light text-white">{value}<span className="text-sm text-slate-400">{suffix}</span></div>
      </div>
      <div className="text-xs uppercase tracking-widest mt-1 opacity-80">{label}</div>
    </div>
  );
}
