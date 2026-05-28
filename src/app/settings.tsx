import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { Bell, Camera, ChevronLeft, LogOut, User } from "lucide-react-native";
import { useEffect, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { GridBackground } from "@/components/ui/GridBackground";
import { NeonButton } from "@/components/ui/NeonButton";
import { ErrorState, LoadingState } from "@/components/ui/StateViews";
import { signOut, useAuthStore } from "@/lib/auth";
import type { ReminderTone } from "@/lib/database.types";
import { syncReminders } from "@/lib/notifications";
import { uploadAvatar, useProfile, useUpdateProfile } from "@/lib/profile";
import { useDashboardData } from "@/lib/storage";

const TIME_OPTIONS = [
  "18:00", "18:30", "19:00", "19:30", "20:00", "20:30", "21:00", "21:30", "22:00",
];
const TONES: { key: ReminderTone; label: string }[] = [
  { key: "gentle", label: "Gentle" },
  { key: "direct", label: "Direct" },
  { key: "cheeky", label: "Cheeky" },
];

function label12h(t: string): string {
  const [h, m] = t.split(":").map((n) => parseInt(n, 10));
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m.toString().padStart(2, "0")} ${ampm}`;
}

export default function SettingsScreen() {
  const router = useRouter();
  const userId = useAuthStore((s) => s.session?.user.id);
  const { data: profile, isLoading: profileLoading, isError, refetch } =
    useProfile();
  const updateProfile = useUpdateProfile();
  const { habits, logs } = useDashboardData();

  const [displayName, setDisplayName] = useState("");
  const [identity, setIdentity] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name ?? "");
      setIdentity(profile.identity_statement);
    }
  }, [profile]);

  if (isError) return <ErrorState onRetry={() => void refetch()} />;
  if (profileLoading || !profile) return <LoadingState label="Loading profile" />;

  // Reminder fields write immediately and reschedule.
  const patchReminder = async (
    patch: Partial<
      Pick<
        typeof profile,
        "reminder_enabled" | "reminder_time" | "reminder_tone"
      >
    >,
  ) => {
    const updated = await updateProfile.mutateAsync(patch);
    await syncReminders(updated, habits, logs);
  };

  const saveProfile = async () => {
    await updateProfile.mutateAsync({
      display_name: displayName.trim() || profile.display_name,
      identity_statement: identity.trim() || profile.identity_statement,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const pickAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted || !userId) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled || !result.assets[0]) return;
    setUploading(true);
    try {
      const url = await uploadAvatar(userId, result.assets[0].uri);
      await updateProfile.mutateAsync({ avatar_url: url });
    } finally {
      setUploading(false);
    }
  };

  return (
    <GridBackground>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <View className="flex-row items-center gap-2 px-4 py-3">
          <Pressable onPress={() => router.back()} hitSlop={8} className="p-1">
            <ChevronLeft size={24} color="#e2e8f0" />
          </Pressable>
          <Text className="text-white text-xl font-medium">Settings</Text>
        </View>

        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 48 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Profile */}
          <Card className="p-5">
            <Text className="text-cyan-300/70 text-xs uppercase tracking-[3px] mb-4">
              Profile
            </Text>
            <View className="items-center mb-4">
              <Pressable onPress={pickAvatar} disabled={uploading}>
                <View
                  className="w-20 h-20 rounded-full border border-cyan-400/40 bg-cyan-500/10 items-center justify-center overflow-hidden"
                  style={{ opacity: uploading ? 0.5 : 1 }}
                >
                  {profile.avatar_url ? (
                    <Image
                      source={{ uri: profile.avatar_url }}
                      style={{ width: "100%", height: "100%" }}
                      resizeMode="cover"
                    />
                  ) : (
                    <User size={30} color="#67e8f9" />
                  )}
                </View>
                <View className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-cyan-500 items-center justify-center border-2 border-[#04060f]">
                  <Camera size={13} color="#04060f" />
                </View>
              </Pressable>
            </View>

            <View className="gap-3">
              <Field
                label="Display name"
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Your name"
                maxLength={40}
              />
              <Field
                label="Identity statement"
                value={identity}
                onChangeText={setIdentity}
                placeholder="A person who…"
                multiline
                maxLength={120}
                onVoiceTranscript={(t) =>
                  setIdentity((p) => (p ? `${p} ${t}` : t))
                }
              />
              <NeonButton
                variant="cyan"
                onPress={saveProfile}
                disabled={updateProfile.isPending}
              >
                {saved ? "Saved" : "Save profile"}
              </NeonButton>
            </View>
          </Card>

          {/* Reminders */}
          <Card className="p-5">
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-row items-center gap-2">
                <Bell size={13} color="#fcd34d" />
                <Text className="text-amber-300/70 text-xs uppercase tracking-[3px]">
                  Daily reminder
                </Text>
              </View>
              <Switch
                value={profile.reminder_enabled}
                onValueChange={(v) => void patchReminder({ reminder_enabled: v })}
                trackColor={{ false: "#334155", true: "#0891b2" }}
                thumbColor="#e2e8f0"
              />
            </View>

            <Text className="text-slate-400 text-xs uppercase tracking-[2px] mb-2">
              Time
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {TIME_OPTIONS.map((t) => {
                const active = profile.reminder_time.startsWith(t);
                return (
                  <Pressable
                    key={t}
                    onPress={() => void patchReminder({ reminder_time: `${t}:00` })}
                    disabled={!profile.reminder_enabled}
                    className="px-3 py-2 rounded-xl border"
                    style={{
                      opacity: profile.reminder_enabled ? 1 : 0.4,
                      borderColor: active
                        ? "rgba(34,211,238,0.6)"
                        : "rgba(255,255,255,0.1)",
                      backgroundColor: active
                        ? "rgba(6,182,212,0.2)"
                        : "rgba(255,255,255,0.05)",
                    }}
                  >
                    <Text
                      style={{
                        color: active ? "#cffafe" : "#94a3b8",
                        fontSize: 13,
                        fontVariant: ["tabular-nums"],
                      }}
                    >
                      {label12h(t)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text className="text-slate-400 text-xs uppercase tracking-[2px] mb-2 mt-5">
              Coaching tone
            </Text>
            <View className="flex-row gap-2">
              {TONES.map((tone) => {
                const active = profile.reminder_tone === tone.key;
                return (
                  <Pressable
                    key={tone.key}
                    onPress={() => void patchReminder({ reminder_tone: tone.key })}
                    disabled={!profile.reminder_enabled}
                    className="flex-1 px-3 py-2.5 rounded-xl border items-center"
                    style={{
                      opacity: profile.reminder_enabled ? 1 : 0.4,
                      borderColor: active
                        ? "rgba(251,191,36,0.5)"
                        : "rgba(255,255,255,0.1)",
                      backgroundColor: active
                        ? "rgba(251,191,36,0.15)"
                        : "rgba(255,255,255,0.05)",
                    }}
                  >
                    <Text
                      style={{
                        color: active ? "#fde68a" : "#94a3b8",
                        fontSize: 13,
                        fontWeight: "500",
                      }}
                    >
                      {tone.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </Card>

          <NeonButton variant="danger" onPress={signOut}>
            <LogOut size={16} color="#fecdd3" />
            <Text style={{ color: "#fecdd3", fontSize: 14, fontWeight: "500" }}>
              Sign out
            </Text>
          </NeonButton>
        </ScrollView>
      </SafeAreaView>
    </GridBackground>
  );
}
