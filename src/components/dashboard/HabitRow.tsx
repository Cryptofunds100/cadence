import {
  Activity,
  AlertTriangle,
  Check,
  Edit3,
  Flame,
  Shield,
  Trash2,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { NeonButton } from "@/components/ui/NeonButton";
import { MicButton } from "@/components/voice/MicButton";
import {
  CATEGORIES,
  computeMomentum,
  computeStreak,
  missedYesterday,
  todayKey,
  type Habit,
  type Logs,
} from "@/lib/stats";

const ACCENT = {
  cyan: { bg: "rgba(6,182,212,0.10)", border: "rgba(34,211,238,0.30)", text: "#67e8f9" },
  amber: { bg: "rgba(251,191,36,0.10)", border: "rgba(251,191,36,0.30)", text: "#fcd34d" },
};

export function HabitRow({
  habit,
  logs,
  onCheck,
  onUncheck,
  onEdit,
  onDelete,
  onReflect,
  onForgive,
  forgivenessLeft,
}: {
  habit: Habit;
  logs: Logs;
  onCheck: (id: string) => void;
  onUncheck: (id: string) => void;
  onEdit: (habit: Habit) => void;
  onDelete: (id: string) => void;
  onReflect: (id: string, text: string) => void;
  onForgive: (id: string) => void;
  forgivenessLeft: number;
}) {
  const today = todayKey();
  const entry = logs[today]?.habits?.[habit.id];
  const completed = !!entry?.completed;
  const forgiven = !!entry?.forgiven;
  const reflection = entry?.reflection ?? "";
  const streak = computeStreak(habit.id, logs);
  const momentum = computeMomentum(habit.id, logs);
  const yesterdayMissed = missedYesterday(habit.id, logs);

  const cat = CATEGORIES[habit.category] ?? CATEGORIES.learning;
  const Icon = cat.icon;
  const c = ACCENT[cat.accent];

  const [showReflect, setShowReflect] = useState(false);
  const [reflectDraft, setReflectDraft] = useState(reflection);
  useEffect(() => setReflectDraft(reflection), [reflection]);

  return (
    <View
      style={{
        borderRadius: 12,
        borderWidth: 1,
        borderColor: c.border,
        backgroundColor: c.bg,
        padding: 16,
      }}
    >
      <View className="flex-row items-start gap-3">
        <View
          className="w-10 h-10 rounded-lg items-center justify-center"
          style={{ borderWidth: 1, borderColor: c.border, backgroundColor: c.bg }}
        >
          <Icon size={20} color={c.text} />
        </View>

        <View className="flex-1">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 pr-2">
              <Text className="text-slate-500 text-[10px] uppercase tracking-[2px]">
                {cat.name}
              </Text>
              <Text className="text-white text-base font-medium" numberOfLines={1}>
                {habit.name}
              </Text>
            </View>
            <View className="flex-row gap-1">
              <Pressable
                onPress={() => onEdit(habit)}
                className="p-1.5 rounded-md"
                hitSlop={6}
              >
                <Edit3 size={15} color="#94a3b8" />
              </Pressable>
              <Pressable
                onPress={() => onDelete(habit.id)}
                className="p-1.5 rounded-md"
                hitSlop={6}
              >
                <Trash2 size={15} color="#94a3b8" />
              </Pressable>
            </View>
          </View>

          <View className="flex-row flex-wrap items-center gap-3 mt-2">
            <View className="flex-row items-center gap-1.5">
              <Flame size={14} color={streak > 0 ? "#fb923c" : "#475569"} />
              <Text className="text-slate-300 text-xs font-medium" style={{ fontVariant: ["tabular-nums"] }}>
                {streak}
              </Text>
              <Text className="text-slate-500 text-xs">
                day{streak === 1 ? "" : "s"}
              </Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <Activity size={14} color={c.text} />
              <Text className="text-slate-300 text-xs font-medium" style={{ fontVariant: ["tabular-nums"] }}>
                {momentum}%
              </Text>
              <Text className="text-slate-500 text-xs">30d</Text>
            </View>
            {yesterdayMissed && !completed && !forgiven ? (
              <View className="flex-row items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-400/20">
                <AlertTriangle size={12} color="#fcd34d" />
                <Text className="text-amber-300/90 text-xs">Don't miss twice</Text>
              </View>
            ) : null}
          </View>

          {habit.cue || habit.routine || habit.reward ? (
            <View className="mt-2 gap-0.5">
              {habit.cue ? (
                <Text className="text-slate-400 text-xs">
                  <Text className="text-slate-500">Cue · </Text>
                  {habit.cue}
                </Text>
              ) : null}
              {habit.routine ? (
                <Text className="text-slate-400 text-xs">
                  <Text className="text-slate-500">Routine · </Text>
                  {habit.routine}
                </Text>
              ) : null}
              {habit.reward ? (
                <Text className="text-slate-400 text-xs">
                  <Text className="text-slate-500">Reward · </Text>
                  {habit.reward}
                </Text>
              ) : null}
            </View>
          ) : null}

          <View className="flex-row items-center gap-2 mt-3 flex-wrap">
            {!completed && !forgiven ? (
              <NeonButton variant={cat.accent} onPress={() => onCheck(habit.id)}>
                <Check size={16} color={c.text} />
                <Text style={{ color: c.text, fontSize: 14, fontWeight: "500" }}>
                  Done today
                </Text>
              </NeonButton>
            ) : null}
            {completed ? (
              <Pressable
                onPress={() => onUncheck(habit.id)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: c.border,
                  backgroundColor: c.bg,
                }}
              >
                <Check size={16} color={c.text} />
                <Text style={{ color: c.text, fontSize: 14 }}>
                  Logged · tap to undo
                </Text>
              </Pressable>
            ) : null}
            {forgiven && !completed ? (
              <View className="flex-row items-center gap-2 px-3 py-2 rounded-xl border border-purple-400/30 bg-purple-500/10">
                <Shield size={16} color="#d8b4fe" />
                <Text className="text-purple-200 text-sm">Forgiveness used</Text>
              </View>
            ) : null}
            {!completed && !forgiven && yesterdayMissed && forgivenessLeft > 0 ? (
              <Pressable
                onPress={() => onForgive(habit.id)}
                className="flex-row items-center gap-1.5 px-2 py-2 rounded-xl border border-purple-400/30 bg-purple-500/5"
              >
                <Shield size={14} color="#d8b4fe" />
                <Text className="text-purple-200 text-xs">Forgive</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={() => setShowReflect((s) => !s)}
              className="flex-row items-center gap-1 ml-auto"
            >
              <Edit3 size={12} color="#94a3b8" />
              <Text className="text-slate-400 text-xs">
                {reflection ? "Edit reflection" : "Reflect"}
              </Text>
            </Pressable>
          </View>

          {showReflect ? (
            <View className="flex-row gap-2 mt-2">
              <TextInput
                value={reflectDraft}
                onChangeText={setReflectDraft}
                placeholder="One sentence about how this went…"
                placeholderTextColor="#64748b"
                maxLength={160}
                style={{
                  flex: 1,
                  backgroundColor: "rgba(0,0,0,0.3)",
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.1)",
                  borderRadius: 10,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  color: "#fff",
                  fontSize: 12,
                }}
              />
              <MicButton
                onTranscript={(t) =>
                  setReflectDraft((p) => (p ? `${p} ${t}` : t))
                }
              />
              <NeonButton
                variant="ghost"
                onPress={() => {
                  onReflect(habit.id, reflectDraft);
                  setShowReflect(false);
                }}
              >
                Save
              </NeonButton>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}
