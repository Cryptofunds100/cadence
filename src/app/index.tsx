import { useRouter } from "expo-router";
import {
  Award,
  Flame,
  Mic,
  Moon,
  Plus,
  Sun,
  Target,
  User,
  Zap,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { BeginnerTip } from "@/components/dashboard/BeginnerTip";
import { DataPersistencePanel } from "@/components/dashboard/DataPersistencePanel";
import { FooterBar } from "@/components/dashboard/FooterBar";
import { HabitModal } from "@/components/dashboard/HabitModal";
import { HabitRow } from "@/components/dashboard/HabitRow";
import { IdentityBar } from "@/components/dashboard/IdentityBar";
import { MomentumChart } from "@/components/dashboard/MomentumChart";
import { MoodHeatmap } from "@/components/dashboard/MoodHeatmap";
import { MoodPicker } from "@/components/dashboard/MoodPicker";
import { Stat } from "@/components/dashboard/Stat";
import { WeeklyReviewCard } from "@/components/dashboard/WeeklyReviewCard";
import { Card } from "@/components/ui/Card";
import { GridBackground } from "@/components/ui/GridBackground";
import { NeonButton } from "@/components/ui/NeonButton";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { syncReminders } from "@/lib/notifications";
import { useProfile, useUpdateProfile } from "@/lib/profile";
import { isVoiceAvailable } from "@/lib/voice";
import {
  computeStreak,
  identityCountThisWeek,
  isEvening,
  momentumTrend,
  overallMomentum,
  todayKey,
  type Habit,
} from "@/lib/stats";
import {
  useDashboardData,
  useDeleteHabit,
  useEditDailyLog,
  useForgive,
  useSetMood,
  useUpsertHabit,
  type HabitInput,
} from "@/lib/storage";

export default function Dashboard() {
  const router = useRouter();
  const { data: profile } = useProfile();
  const updateProfile = useUpdateProfile();
  const { habits, logs, forgiveness, isLoading, isError, refetch } =
    useDashboardData();

  const editDaily = useEditDailyLog();
  const setMoodM = useSetMood();
  const forgiveM = useForgive();
  const upsertHabit = useUpsertHabit();
  const deleteHabitM = useDeleteHabit();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);

  const today = todayKey();
  const todayMood = logs[today]?.mood ?? null;
  const momentum = overallMomentum(habits, logs);
  const trend = momentumTrend(habits, logs);
  const idCount = identityCountThisWeek(habits, logs);
  const completedToday = habits.filter(
    (h) => logs[today]?.habits?.[h.id]?.completed,
  ).length;
  const bestStreak = habits.length
    ? Math.max(0, ...habits.map((h) => computeStreak(h.id, logs)))
    : 0;
  const identity =
    profile?.identity_statement ??
    "Someone who shows up daily for the work that matters.";

  const check = (id: string) =>
    editDaily.mutate({
      habitId: id,
      date: today,
      patch: { completed: true, forgiven: false, completed_at: new Date().toISOString() },
    });
  const uncheck = (id: string) =>
    editDaily.mutate({
      habitId: id,
      date: today,
      patch: { completed: false, completed_at: null },
    });
  const reflect = (id: string, text: string) =>
    editDaily.mutate({ habitId: id, date: today, patch: { reflection: text } });
  const forgive = (id: string) =>
    forgiveM.mutate({ habitId: id, currentUsed: forgiveness.used });

  const onSaveHabit = (input: HabitInput) => {
    upsertHabit.mutate({ id: editingHabit?.id, input });
    setModalOpen(false);
    setEditingHabit(null);
  };

  const onDeleteHabit = (id: string) => {
    Alert.alert("Delete habit", "Delete this habit and its history?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => deleteHabitM.mutate(id) },
    ]);
  };

  // Keep the daily reminder + its smart copy in sync with current state.
  useEffect(() => {
    if (!profile || isLoading) return;
    void syncReminders(profile, habits, logs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    profile?.reminder_enabled,
    profile?.reminder_time,
    profile?.reminder_tone,
    isLoading,
    habits.length,
    completedToday,
  ]);

  if (isError && habits.length === 0) {
    return <ErrorState onRetry={refetch} />;
  }
  if (isLoading && habits.length === 0) {
    return <LoadingState label="Loading dashboard" />;
  }

  return (
    <GridBackground>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 48 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Header — tap your name/avatar to edit your profile */}
          <View className="flex-row items-center justify-end">
            <Pressable
              onPress={() => router.push("/settings")}
              hitSlop={6}
              style={({ pressed }) => ({
                transform: [{ scale: pressed ? 0.97 : 1 }],
              })}
              className="flex-row items-center gap-2.5 pl-3 pr-2.5 py-1.5 rounded-full border border-white/10 bg-white/5"
            >
              <Text className="text-white text-sm font-medium">
                {profile?.display_name ?? "Profile"}
              </Text>
              <View className="w-8 h-8 rounded-full border border-cyan-400/40 bg-cyan-500/10 items-center justify-center overflow-hidden">
                {profile?.avatar_url ? (
                  <Image
                    source={{ uri: profile.avatar_url }}
                    style={{ width: "100%", height: "100%" }}
                    resizeMode="cover"
                  />
                ) : (
                  <User size={15} color="#67e8f9" />
                )}
              </View>
            </Pressable>
          </View>

          <IdentityBar
            identity={identity}
            setIdentity={(v) => updateProfile.mutate({ identity_statement: v })}
            momentum={momentum}
            trend={trend}
            identityCount={idCount}
          />

          {/* Check-in card */}
          <Card className="p-5">
            <View className="flex-row items-center justify-between mb-3">
              <View>
                <View className="flex-row items-center gap-2">
                  {isEvening() ? (
                    <Moon size={12} color="#67e8f9" />
                  ) : (
                    <Sun size={12} color="#67e8f9" />
                  )}
                  <Text className="text-cyan-300/70 text-xs uppercase tracking-[3px]">
                    {isEvening() ? "Evening check-in" : "Today"}
                  </Text>
                </View>
                <Text className="text-white text-lg font-medium">
                  {completedToday}/{habits.length || "—"} done
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                {isVoiceAvailable() && habits.length > 0 ? (
                  <Pressable
                    onPress={() => router.push("/voice-capture")}
                    className="flex-row items-center gap-1.5 px-3 py-2 rounded-xl border border-cyan-400/40 bg-cyan-500/10"
                  >
                    <Mic size={14} color="#a5f3fc" />
                    <Text className="text-cyan-200 text-xs">Speak</Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => {
                    setEditingHabit(null);
                    setModalOpen(true);
                  }}
                  className="flex-row items-center gap-1.5 px-3 py-2 rounded-xl border border-cyan-400/40 bg-cyan-500/10"
                >
                  <Plus size={14} color="#a5f3fc" />
                  <Text className="text-cyan-200 text-xs">Habit</Text>
                </Pressable>
              </View>
            </View>

            {habits.length === 0 ? (
              <View className="items-center py-8">
                <View className="w-12 h-12 rounded-2xl border border-cyan-400/30 bg-cyan-500/10 items-center justify-center mb-3">
                  <Target size={24} color="#67e8f9" />
                </View>
                <Text className="text-slate-300 text-sm">Start with 1–3 habits.</Text>
                <Text className="text-slate-500 text-xs mt-1 text-center">
                  Pick something you'd want to do even on a bad day.
                </Text>
                <View className="mt-4">
                  <NeonButton variant="cyan" onPress={() => setModalOpen(true)}>
                    <Plus size={16} color="#a5f3fc" />
                    <Text style={{ color: "#a5f3fc", fontSize: 14, fontWeight: "500" }}>
                      Add your first habit
                    </Text>
                  </NeonButton>
                </View>
              </View>
            ) : (
              <View className="gap-3">
                {habits.map((h) => (
                  <HabitRow
                    key={h.id}
                    habit={h}
                    logs={logs}
                    onCheck={check}
                    onUncheck={uncheck}
                    onEdit={(habit) => {
                      setEditingHabit(habit);
                      setModalOpen(true);
                    }}
                    onDelete={onDeleteHabit}
                    onReflect={reflect}
                    onForgive={forgive}
                    forgivenessLeft={Math.max(0, 2 - forgiveness.used)}
                  />
                ))}
              </View>
            )}
          </Card>

          <BeginnerTip habitCount={habits.length} />

          <MomentumChart habits={habits} logs={logs} />
          <MoodHeatmap logs={logs} />
          <MoodPicker mood={todayMood} setMood={(n) => setMoodM.mutate(n)} />

          <WeeklyReviewCard habits={habits} logs={logs} identity={identity} />

          {/* Quick stats */}
          <Card className="p-4">
            <Text className="text-slate-400 text-xs uppercase tracking-[3px] mb-3">
              This week
            </Text>
            <View className="gap-3">
              <View className="flex-row gap-3">
                <Stat label="Identity proofs" value={idCount} icon={Award} accent="amber" />
                <Stat label="Best streak" value={bestStreak} icon={Flame} accent="cyan" suffix="d" />
              </View>
              <View className="flex-row gap-3">
                <Stat label="30d momentum" value={momentum} icon={Zap} accent="cyan" suffix="%" />
                <Stat label="Habits active" value={habits.length} icon={Target} accent="amber" />
              </View>
            </View>
          </Card>

          <FooterBar habits={habits} forgivenessUsed={forgiveness.used} />
          <DataPersistencePanel />
        </ScrollView>
      </SafeAreaView>

      <HabitModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingHabit(null);
        }}
        onSave={onSaveHabit}
        editing={editingHabit}
        habitCount={habits.length}
      />
    </GridBackground>
  );
}
