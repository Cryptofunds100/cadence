import { useRouter } from "expo-router";
import { BookOpen, Briefcase } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { StepShell } from "@/components/onboarding/StepShell";
import { Field } from "@/components/ui/Field";
import { NeonButton } from "@/components/ui/NeonButton";
import { useOnboardingDraft } from "@/lib/onboarding";

const SUGGESTIONS = {
  learning: [
    "Someone who learns something new every single day.",
    "A lifelong learner who turns curiosity into skill.",
    "Someone who reads, practices, and grows on purpose.",
  ],
  work: [
    "Someone who does focused, meaningful work daily.",
    "A person who ships consistently and finishes what they start.",
    "Someone who shows up for the work that matters.",
  ],
};

export default function OnboardingIdentity() {
  const router = useRouter();
  const { identityStatement, setDraft } = useOnboardingDraft();

  return (
    <StepShell
      step={2}
      eyebrow="Step 2 of 3"
      title="Who are you becoming?"
      subtitle="Habits are votes for an identity. Write the person this app is helping you become — you can edit it anytime."
      footer={
        <NeonButton
          variant="cyan"
          disabled={identityStatement.trim().length === 0}
          onPress={() => router.push("/onboarding/reminders")}
        >
          Continue
        </NeonButton>
      }
    >
      <Field
        label="Identity statement"
        value={identityStatement}
        onChangeText={(t) => setDraft({ identityStatement: t })}
        placeholder="A person who…"
        multiline
        maxLength={120}
        onVoiceTranscript={(t) =>
          setDraft({
            identityStatement: identityStatement
              ? `${identityStatement} ${t}`
              : t,
          })
        }
      />

      <View className="mt-5 flex-row items-center gap-2">
        <BookOpen size={13} color="#67e8f9" />
        <Text className="text-cyan-300/70 text-xs uppercase tracking-[3px]">
          Learning &amp; Growth
        </Text>
      </View>
      <View className="mt-2 gap-2">
        {SUGGESTIONS.learning.map((s) => (
          <SuggestionChip
            key={s}
            text={s}
            accent="cyan"
            onPress={() => setDraft({ identityStatement: s })}
          />
        ))}
      </View>

      <View className="mt-5 flex-row items-center gap-2">
        <Briefcase size={13} color="#fbbf24" />
        <Text className="text-amber-300/70 text-xs uppercase tracking-[3px]">
          Work &amp; Productivity
        </Text>
      </View>
      <View className="mt-2 gap-2">
        {SUGGESTIONS.work.map((s) => (
          <SuggestionChip
            key={s}
            text={s}
            accent="amber"
            onPress={() => setDraft({ identityStatement: s })}
          />
        ))}
      </View>
    </StepShell>
  );
}

function SuggestionChip({
  text,
  accent,
  onPress,
}: {
  text: string;
  accent: "cyan" | "amber";
  onPress: () => void;
}) {
  const border = accent === "cyan" ? "border-cyan-400/20" : "border-amber-400/20";
  const bg = accent === "cyan" ? "bg-cyan-500/5" : "bg-amber-500/5";
  const color = accent === "cyan" ? "text-cyan-100/80" : "text-amber-100/80";
  return (
    <Pressable
      onPress={onPress}
      className={`px-3 py-2.5 rounded-xl border ${border} ${bg}`}
      style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.98 : 1 }] })}
    >
      <Text className={`text-sm ${color}`}>{text}</Text>
    </Pressable>
  );
}
