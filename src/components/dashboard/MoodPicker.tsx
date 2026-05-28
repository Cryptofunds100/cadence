import { Pressable, Text, View } from "react-native";

import { Card } from "@/components/ui/Card";

const LABELS: Record<number, string> = {
  1: "Drained",
  2: "Low",
  3: "OK",
  4: "Good",
  5: "Charged",
};

export function MoodPicker({
  mood,
  setMood,
}: {
  mood: number | null;
  setMood: (n: number) => void;
}) {
  return (
    <Card className="p-4">
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-slate-400 text-xs uppercase tracking-[3px]">
            Today's energy
          </Text>
          <Text className="text-slate-300 text-sm mt-0.5">
            {mood ? LABELS[mood] : "Tap to log"}
          </Text>
        </View>
        <View className="flex-row gap-1">
          {[1, 2, 3, 4, 5].map((n) => {
            const active = mood === n;
            return (
              <Pressable
                key={n}
                onPress={() => setMood(n)}
                style={({ pressed }) => ({
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  borderWidth: 1,
                  alignItems: "center",
                  justifyContent: "center",
                  transform: [{ scale: pressed ? 0.92 : 1 }],
                  borderColor: active
                    ? "rgba(34,211,238,0.6)"
                    : "rgba(255,255,255,0.1)",
                  backgroundColor: active
                    ? "rgba(6,182,212,0.2)"
                    : "rgba(255,255,255,0.05)",
                })}
              >
                <Text
                  style={{
                    color: active ? "#cffafe" : "#94a3b8",
                    fontWeight: "500",
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {n}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </Card>
  );
}
