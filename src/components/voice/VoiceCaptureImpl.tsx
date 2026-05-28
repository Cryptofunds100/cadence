import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";
import { useRouter } from "expo-router";
import { Check, ChevronLeft, Mic, Square, X } from "lucide-react-native";
import { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Card } from "@/components/ui/Card";
import { GridBackground } from "@/components/ui/GridBackground";
import { NeonButton } from "@/components/ui/NeonButton";
import {
  parseQuickCapture,
  type QuickCaptureResult,
} from "@/lib/quick-capture";
import { todayKey } from "@/lib/stats";
import { useEditDailyLog, useHabits, useSetMood } from "@/lib/storage";

type Phase = "idle" | "listening" | "parsing" | "confirm" | "applying";

export default function VoiceCaptureImpl() {
  const router = useRouter();
  const { data: habits = [] } = useHabits();
  const editDaily = useEditDailyLog();
  const setMood = useSetMood();

  const [phase, setPhase] = useState<Phase>("idle");
  const [transcript, setTranscript] = useState("");
  const [result, setResult] = useState<QuickCaptureResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const pulse = useRef(new Animated.Value(1)).current;

  const habitName = useMemo(() => {
    const m = new Map(habits.map((h) => [h.id, h.name]));
    return (id: string) => m.get(id) ?? "Unknown habit";
  }, [habits]);

  useSpeechRecognitionEvent("result", (e) => {
    setTranscript(e.results[0]?.transcript ?? "");
  });
  useSpeechRecognitionEvent("error", (e) => {
    setError(e.message || "Speech recognition failed.");
    setPhase("idle");
  });
  useSpeechRecognitionEvent("end", () => {
    setTranscript((current) => {
      if (current.trim()) void runParse(current.trim());
      else setPhase("idle");
      return current;
    });
  });

  const startListening = async () => {
    setError(null);
    setTranscript("");
    setResult(null);
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) {
      setError("Microphone & speech permission denied.");
      return;
    }
    setPhase("listening");
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.25, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    ).start();
    ExpoSpeechRecognitionModule.start({
      lang: "en-US",
      interimResults: true,
      continuous: true,
    });
  };

  const stopListening = () => {
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {
      // already stopped — "end" event will drive parsing
    }
  };

  const runParse = async (text: string) => {
    setPhase("parsing");
    try {
      const parsed = await parseQuickCapture(text, habits);
      if (parsed.checkins.length === 0 && parsed.mood === null) {
        setError("Couldn't match that to any habits. Try again.");
        setPhase("idle");
        return;
      }
      setResult(parsed);
      setPhase("confirm");
    } catch {
      setError("Couldn't process that. Check your connection and try again.");
      setPhase("idle");
    }
  };

  const apply = async () => {
    if (!result) return;
    setPhase("applying");
    const date = todayKey();
    for (const c of result.checkins) {
      await editDaily.mutateAsync({
        habitId: c.habit_id,
        date,
        patch: {
          completed: c.completed,
          ...(c.completed ? { completed_at: new Date().toISOString() } : {}),
          ...(c.reflection ? { reflection: c.reflection } : {}),
        },
      });
    }
    if (result.mood !== null) await setMood.mutateAsync(result.mood);
    router.back();
  };

  return (
    <GridBackground>
      <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
        <View className="flex-row items-center gap-2 px-4 py-3">
          <Pressable onPress={() => router.back()} hitSlop={8} className="p-1">
            <ChevronLeft size={24} color="#e2e8f0" />
          </Pressable>
          <Text className="text-white text-xl font-medium">Quick capture</Text>
        </View>

        {phase !== "confirm" && phase !== "applying" ? (
          <View className="flex-1 items-center justify-center px-8">
            <Pressable
              onPress={phase === "listening" ? stopListening : startListening}
              disabled={phase === "parsing"}
            >
              <Animated.View
                style={{
                  width: 128,
                  height: 128,
                  borderRadius: 64,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 1,
                  borderColor: "rgba(34,211,238,0.5)",
                  backgroundColor: "rgba(6,182,212,0.15)",
                  transform: [{ scale: phase === "listening" ? pulse : 1 }],
                }}
              >
                {phase === "parsing" ? (
                  <ActivityIndicator size="large" color="#67e8f9" />
                ) : phase === "listening" ? (
                  <Square size={44} color="#67e8f9" fill="#67e8f9" />
                ) : (
                  <Mic size={52} color="#67e8f9" />
                )}
              </Animated.View>
            </Pressable>

            <Text className="text-cyan-300/70 text-xs uppercase tracking-[3px] mt-8">
              {phase === "listening"
                ? "Listening — tap to finish"
                : phase === "parsing"
                  ? "Understanding…"
                  : "Tap and speak your check-in"}
            </Text>
            <Text className="text-white text-lg font-light text-center mt-3 leading-relaxed">
              {transcript ||
                (phase === "idle"
                  ? "e.g. “I read 10 pages, felt good, energy 4”"
                  : "")}
            </Text>
            {error ? (
              <Text className="text-rose-300 text-sm mt-4 text-center">
                {error}
              </Text>
            ) : null}
          </View>
        ) : (
          <ScrollView
            className="flex-1 px-5"
            contentContainerStyle={{ paddingBottom: 32, gap: 12 }}
          >
            <Text className="text-slate-400 text-sm mt-2">
              Here's what I heard — confirm to apply.
            </Text>
            {result?.checkins.map((c) => (
              <Card key={c.habit_id} className="p-4">
                <View className="flex-row items-center gap-3">
                  <View
                    className="w-8 h-8 rounded-lg items-center justify-center"
                    style={{
                      backgroundColor: c.completed
                        ? "rgba(16,185,129,0.15)"
                        : "rgba(244,63,94,0.12)",
                      borderWidth: 1,
                      borderColor: c.completed
                        ? "rgba(52,211,153,0.4)"
                        : "rgba(251,113,133,0.4)",
                    }}
                  >
                    {c.completed ? (
                      <Check size={16} color="#6ee7b7" />
                    ) : (
                      <X size={16} color="#fda4af" />
                    )}
                  </View>
                  <View className="flex-1">
                    <Text className="text-white text-base font-medium">
                      {habitName(c.habit_id)}
                    </Text>
                    <Text className="text-slate-400 text-xs">
                      {c.completed ? "Mark as done" : "Mark as not done"}
                      {c.reflection ? ` · “${c.reflection}”` : ""}
                    </Text>
                  </View>
                </View>
              </Card>
            ))}
            {result?.mood !== null && result ? (
              <Card className="p-4">
                <Text className="text-slate-400 text-xs uppercase tracking-[2px]">
                  Energy / mood
                </Text>
                <Text className="text-white text-lg mt-1">
                  {result.mood} / 5
                </Text>
              </Card>
            ) : null}

            <View className="gap-2 mt-2">
              <NeonButton
                variant="cyan"
                onPress={apply}
                disabled={phase === "applying"}
              >
                {phase === "applying" ? "Applying…" : "Apply check-ins"}
              </NeonButton>
              <NeonButton
                variant="ghost"
                onPress={() => {
                  setResult(null);
                  setTranscript("");
                  setPhase("idle");
                }}
              >
                Try again
              </NeonButton>
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </GridBackground>
  );
}
