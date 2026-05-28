import { AlertTriangle, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Field } from "@/components/ui/Field";
import { NeonButton } from "@/components/ui/NeonButton";
import type { HabitCategory } from "@/lib/database.types";
import { CATEGORIES, EXAMPLE_HABITS, type Habit } from "@/lib/stats";
import type { HabitInput } from "@/lib/storage";

export function HabitModal({
  open,
  onClose,
  onSave,
  editing,
  habitCount,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (input: HabitInput) => void;
  editing: Habit | null;
  habitCount: number;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<HabitCategory>("learning");
  const [cue, setCue] = useState("");
  const [routine, setRoutine] = useState("");
  const [reward, setReward] = useState("");

  useEffect(() => {
    if (editing) {
      setName(editing.name);
      setCategory(editing.category);
      setCue(editing.cue ?? "");
      setRoutine(editing.routine ?? "");
      setReward(editing.reward ?? "");
    } else {
      setName("");
      setCategory("learning");
      setCue("");
      setRoutine("");
      setReward("");
    }
  }, [editing, open]);

  const overLimit = !editing && habitCount >= 5;

  return (
    <Modal
      visible={open}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: "#050818" }}>
        <SafeAreaView style={{ flex: 1 }}>
          <View className="flex-row items-center justify-between px-5 py-4 border-b border-white/10">
            <View>
              <Text className="text-white text-xl font-medium">
                {editing ? "Edit habit" : "New habit"}
              </Text>
              <Text className="text-slate-400 text-xs mt-0.5">
                Cue → Routine → Reward keeps it sticky.
              </Text>
            </View>
            <Pressable onPress={onClose} className="p-2" hitSlop={8}>
              <X size={22} color="#94a3b8" />
            </Pressable>
          </View>

          <ScrollView
            className="flex-1 px-5"
            contentContainerStyle={{ paddingVertical: 20, gap: 16 }}
            keyboardShouldPersistTaps="handled"
          >
            {overLimit ? (
              <View className="flex-row gap-3 p-3 rounded-xl border border-rose-400/30 bg-rose-500/10">
                <AlertTriangle size={20} color="#fda4af" />
                <View className="flex-1">
                  <Text className="text-rose-200 font-medium text-sm">
                    5 habit limit reached
                  </Text>
                  <Text className="text-rose-200/80 text-xs mt-1 leading-relaxed">
                    Research is clear: 3–5 habits is the sweet spot for
                    beginners. Adding a 6th tanks adherence on all of them.
                    Master what you have first.
                  </Text>
                </View>
              </View>
            ) : null}

            <Field
              label="Name"
              value={name}
              onChangeText={setName}
              placeholder="e.g. Read 10 pages"
              onVoiceTranscript={(t) => setName((p) => (p ? `${p} ${t}` : t))}
            />

            <View>
              <Text className="text-slate-400 text-xs uppercase tracking-[3px] mb-2">
                Category
              </Text>
              <View className="flex-row gap-2">
                {(Object.keys(CATEGORIES) as HabitCategory[]).map((k) => {
                  const v = CATEGORIES[k];
                  const I = v.icon;
                  const active = category === k;
                  const cyan = v.accent === "cyan";
                  return (
                    <Pressable
                      key={k}
                      onPress={() => setCategory(k)}
                      className="flex-1 flex-row items-center gap-2 px-3 py-2.5 rounded-lg border"
                      style={{
                        borderColor: active
                          ? cyan
                            ? "rgba(34,211,238,0.5)"
                            : "rgba(251,191,36,0.5)"
                          : "rgba(255,255,255,0.1)",
                        backgroundColor: active
                          ? cyan
                            ? "rgba(6,182,212,0.15)"
                            : "rgba(251,191,36,0.15)"
                          : "rgba(255,255,255,0.05)",
                      }}
                    >
                      <I
                        size={16}
                        color={active ? (cyan ? "#67e8f9" : "#fcd34d") : "#94a3b8"}
                      />
                      <Text
                        style={{
                          fontSize: 12,
                          color: active
                            ? cyan
                              ? "#a5f3fc"
                              : "#fde68a"
                            : "#94a3b8",
                        }}
                      >
                        {v.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Field
              label="Cue · the trigger"
              value={cue}
              onChangeText={setCue}
              placeholder="After morning coffee…"
              onVoiceTranscript={(t) => setCue((p) => (p ? `${p} ${t}` : t))}
            />
            <Field
              label="Routine · the action"
              value={routine}
              onChangeText={setRoutine}
              placeholder="20 min focused practice"
              onVoiceTranscript={(t) => setRoutine((p) => (p ? `${p} ${t}` : t))}
            />
            <Field
              label="Reward · the payoff"
              value={reward}
              onChangeText={setReward}
              placeholder="Mark progress, then break"
              onVoiceTranscript={(t) => setReward((p) => (p ? `${p} ${t}` : t))}
            />

            {!editing ? (
              <View>
                <Text className="text-slate-400 text-xs uppercase tracking-[3px] mb-2">
                  Examples for beginners
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {EXAMPLE_HABITS.map((ex, i) => {
                    const cyan = CATEGORIES[ex.category].accent === "cyan";
                    return (
                      <Pressable
                        key={i}
                        onPress={() => {
                          setName(ex.name);
                          setCategory(ex.category);
                          setCue(ex.cue);
                          setRoutine(ex.routine);
                          setReward(ex.reward);
                        }}
                        className="px-2.5 py-1.5 rounded-lg border"
                        style={{
                          borderColor: cyan
                            ? "rgba(34,211,238,0.2)"
                            : "rgba(251,191,36,0.2)",
                          backgroundColor: cyan
                            ? "rgba(6,182,212,0.05)"
                            : "rgba(251,191,36,0.05)",
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            color: cyan ? "#a5f3fc" : "#fde68a",
                          }}
                        >
                          {ex.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ) : null}

            <View className="flex-row gap-2 pt-2">
              <View className="flex-1">
                <NeonButton variant="ghost" onPress={onClose}>
                  Cancel
                </NeonButton>
              </View>
              <View className="flex-1">
                <NeonButton
                  variant="cyan"
                  disabled={!name.trim() || overLimit}
                  onPress={() =>
                    name.trim() &&
                    !overLimit &&
                    onSave({
                      name: name.trim(),
                      category,
                      cue: cue.trim(),
                      routine: routine.trim(),
                      reward: reward.trim(),
                    })
                  }
                >
                  {editing ? "Save changes" : "Create habit"}
                </NeonButton>
              </View>
            </View>
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}
