import { BarChart3, Shield } from "lucide-react-native";
import { Text, View } from "react-native";

import { Card } from "@/components/ui/Card";
import type { Habit } from "@/lib/stats";

type LoadColor = "slate" | "cyan" | "emerald" | "rose";

const LOAD_COLORS: Record<LoadColor, { text: string; border: string; bg: string }> = {
  slate: { text: "#94a3b8", border: "rgba(100,116,139,0.3)", bg: "rgba(100,116,139,0.1)" },
  cyan: { text: "#67e8f9", border: "rgba(34,211,238,0.3)", bg: "rgba(6,182,212,0.1)" },
  emerald: { text: "#6ee7b7", border: "rgba(52,211,153,0.3)", bg: "rgba(16,185,129,0.1)" },
  rose: { text: "#fda4af", border: "rgba(251,113,133,0.3)", bg: "rgba(244,63,94,0.1)" },
};

export function FooterBar({
  habits,
  forgivenessUsed,
}: {
  habits: Habit[];
  forgivenessUsed: number;
}) {
  const tokensLeft = Math.max(0, 2 - forgivenessUsed);
  const count = habits.length;

  let load = { label: "Empty", color: "slate" as LoadColor, note: "Add 3 habits to start." };
  if (count >= 1 && count <= 2)
    load = { label: "Light", color: "cyan", note: "Add 1–2 more for compound effect." };
  else if (count >= 3 && count <= 5)
    load = { label: "Optimal", color: "emerald", note: "Science-backed sweet spot. Hold this load." };
  else if (count > 5)
    load = { label: "Overloaded", color: "rose", note: "Too many habits dilute consistency. Cut back." };

  const lc = LOAD_COLORS[load.color];

  return (
    <Card className="p-4">
      <View className="gap-5">
        {/* Forgiveness */}
        <View className="flex-row items-start gap-3">
          <View className="w-10 h-10 rounded-lg border border-purple-400/30 bg-purple-500/10 items-center justify-center">
            <Shield size={20} color="#d8b4fe" />
          </View>
          <View className="flex-1">
            <View className="flex-row items-baseline justify-between">
              <Text className="text-purple-300/80 text-xs uppercase tracking-[2px]">
                Forgiveness tokens
              </Text>
              <Text className="text-sm" style={{ fontVariant: ["tabular-nums"] }}>
                <Text className="text-purple-200 font-medium">{tokensLeft}</Text>
                <Text className="text-slate-500"> / 2 this month</Text>
              </Text>
            </View>
            <View className="flex-row gap-1.5 mt-1.5">
              {[0, 1].map((i) => (
                <View
                  key={i}
                  style={{
                    height: 8,
                    flex: 1,
                    borderRadius: 999,
                    backgroundColor:
                      i < tokensLeft ? "#c084fc" : "rgba(255,255,255,0.05)",
                  }}
                />
              ))}
            </View>
            <Text className="text-slate-500 text-xs mt-1.5">
              Protect your streak intentionally — not when you're spiraling.
            </Text>
          </View>
        </View>

        {/* Cognitive load */}
        <View className="flex-row items-start gap-3">
          <View
            className="w-10 h-10 rounded-lg border items-center justify-center"
            style={{ borderColor: lc.border, backgroundColor: lc.bg }}
          >
            <BarChart3 size={20} color={lc.text} />
          </View>
          <View className="flex-1">
            <View className="flex-row items-baseline justify-between">
              <Text className="text-slate-400 text-xs uppercase tracking-[2px]">
                Cognitive load
              </Text>
              <Text className="text-white text-sm" style={{ fontVariant: ["tabular-nums"] }}>
                <Text className="font-medium">{count}</Text>
                <Text className="text-slate-500"> / 5 habits</Text>
              </Text>
            </View>
            <View className="flex-row gap-1 mt-1.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <View
                  key={i}
                  style={{
                    height: 8,
                    flex: 1,
                    borderRadius: 999,
                    backgroundColor:
                      i < count
                        ? count > 5
                          ? "#fb7185"
                          : "#22d3ee"
                        : "rgba(255,255,255,0.05)",
                  }}
                />
              ))}
            </View>
            <Text className="text-slate-500 text-xs mt-1.5">
              <Text style={{ color: lc.text, textTransform: "uppercase" }}>
                {load.label}
              </Text>{" "}
              · {load.note}
            </Text>
          </View>
        </View>
      </View>
    </Card>
  );
}
