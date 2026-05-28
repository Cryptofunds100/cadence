import * as Notifications from "expo-notifications";
import { useRouter } from "expo-router";
import { Bell, Moon } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { StepShell } from "@/components/onboarding/StepShell";
import { NeonButton } from "@/components/ui/NeonButton";
import type { ReminderTone } from "@/lib/database.types";
import { useOnboardingDraft } from "@/lib/onboarding";
import { useUpdateProfile } from "@/lib/profile";

// Evening window 18:00–22:00 in 30-min steps.
const TIME_OPTIONS = [
  "18:00",
  "18:30",
  "19:00",
  "19:30",
  "20:00",
  "20:30",
  "21:00",
  "21:30",
  "22:00",
];

const TONES: { key: ReminderTone; label: string; example: string }[] = [
  { key: "gentle", label: "Gentle", example: "“Whenever you're ready — your habits are waiting.”" },
  { key: "direct", label: "Direct", example: "“Time to check in. 3 habits waiting.”" },
  { key: "cheeky", label: "Cheeky", example: "“Don't make me come find you. Check in.”" },
];

function label12h(t: string): string {
  const [h, m] = t.split(":").map((n) => parseInt(n, 10));
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m.toString().padStart(2, "0")} ${ampm}`;
}

export default function OnboardingReminders() {
  const router = useRouter();
  const draft = useOnboardingDraft();
  const updateProfile = useUpdateProfile();
  const [error, setError] = useState<string | null>(null);

  const finish = async (enableReminders: boolean) => {
    setError(null);
    try {
      if (enableReminders) {
        const { status } = await Notifications.requestPermissionsAsync();
        if (status !== "granted") {
          // Keep going, but reflect that reminders can't fire yet.
          draft.setDraft({ reminderEnabled: false });
        }
      }
      await updateProfile.mutateAsync({
        display_name: draft.displayName.trim(),
        avatar_url: draft.avatarUrl,
        identity_statement: draft.identityStatement.trim(),
        reminder_time: `${draft.reminderTime}:00`,
        reminder_tone: draft.reminderTone,
        reminder_enabled: enableReminders ? draft.reminderEnabled : false,
      });
      draft.reset();
      // The auth/profile gate will route to the dashboard once display_name is set.
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile.");
    }
  };

  const saving = updateProfile.isPending;

  return (
    <StepShell
      step={3}
      eyebrow="Step 3 of 3"
      title="When should we nudge you?"
      subtitle="One evening reminder to check in. The right cue is the difference between a habit and a good intention."
      footer={
        <View className="gap-2">
          <NeonButton
            variant="cyan"
            disabled={saving}
            onPress={() => finish(true)}
          >
            {saving ? "Saving…" : "Enable reminders & finish"}
          </NeonButton>
          <NeonButton
            variant="ghost"
            disabled={saving}
            onPress={() => finish(false)}
          >
            Skip for now
          </NeonButton>
          <Text className="text-slate-500 text-xs text-center mt-1">
            You can change or turn these off anytime in Profile.
          </Text>
        </View>
      }
    >
      <View className="flex-row items-center gap-2 mb-2">
        <Moon size={13} color="#67e8f9" />
        <Text className="text-cyan-300/70 text-xs uppercase tracking-[3px]">
          Reminder time
        </Text>
      </View>
      <View className="flex-row flex-wrap gap-2">
        {TIME_OPTIONS.map((t) => {
          const active = draft.reminderTime === t;
          return (
            <Pressable
              key={t}
              onPress={() => draft.setDraft({ reminderTime: t })}
              className={`px-3 py-2 rounded-xl border ${
                active
                  ? "border-cyan-400/60 bg-cyan-500/20"
                  : "border-white/10 bg-white/5"
              }`}
            >
              <Text
                className={active ? "text-cyan-100 text-sm" : "text-slate-400 text-sm"}
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {label12h(t)}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View className="flex-row items-center gap-2 mb-2 mt-6">
        <Bell size={13} color="#fbbf24" />
        <Text className="text-amber-300/70 text-xs uppercase tracking-[3px]">
          Coaching tone
        </Text>
      </View>
      <View className="gap-2">
        {TONES.map((tone) => {
          const active = draft.reminderTone === tone.key;
          return (
            <Pressable
              key={tone.key}
              onPress={() => draft.setDraft({ reminderTone: tone.key })}
              className={`px-3 py-2.5 rounded-xl border ${
                active
                  ? "border-amber-400/50 bg-amber-500/15"
                  : "border-white/10 bg-white/5"
              }`}
            >
              <Text
                className={`text-sm font-medium ${
                  active ? "text-amber-100" : "text-slate-300"
                }`}
              >
                {tone.label}
              </Text>
              <Text className="text-slate-500 text-xs mt-0.5">{tone.example}</Text>
            </Pressable>
          );
        })}
      </View>

      {error ? (
        <Text className="text-rose-300 text-xs mt-3">{error}</Text>
      ) : null}
    </StepShell>
  );
}
