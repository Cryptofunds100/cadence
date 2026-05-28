import { View, Text } from "react-native";

import { Card } from "@/components/ui/Card";
import { daysAgoKey, type Logs } from "@/lib/stats";

function moodColor(m: number | null | undefined): string {
  if (m == null) return "rgba(255,255,255,0.04)";
  const map: Record<number, string> = {
    1: "rgba(244,63,94,0.55)",
    2: "rgba(251,146,60,0.55)",
    3: "rgba(250,204,21,0.55)",
    4: "rgba(34,211,238,0.6)",
    5: "rgba(52,211,153,0.7)",
  };
  return map[m] ?? "rgba(255,255,255,0.05)";
}

export function MoodHeatmap({ logs }: { logs: Logs }) {
  const cells: { key: string; mood: number | null }[] = [];
  for (let i = 27; i >= 0; i--) {
    const key = daysAgoKey(i);
    cells.push({ key, mood: logs[key]?.mood ?? null });
  }
  const rows: (typeof cells)[] = [];
  for (let r = 0; r < 4; r++) rows.push(cells.slice(r * 7, r * 7 + 7));

  return (
    <Card className="p-5">
      <View className="flex-row items-center justify-between mb-3">
        <View>
          <Text className="text-amber-300/70 text-xs uppercase tracking-[3px]">
            Mood heatmap
          </Text>
          <Text className="text-white text-lg font-medium">Last 28 days</Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <Text className="text-slate-500 text-xs">low</Text>
          {[1, 2, 3, 4, 5].map((m) => (
            <View
              key={m}
              style={{
                width: 12,
                height: 12,
                borderRadius: 3,
                backgroundColor: moodColor(m),
              }}
            />
          ))}
          <Text className="text-slate-500 text-xs">high</Text>
        </View>
      </View>
      <View style={{ gap: 6 }}>
        {rows.map((row, ri) => (
          <View key={ri} className="flex-row" style={{ gap: 6 }}>
            {row.map((c) => (
              <View
                key={c.key}
                style={{
                  flex: 1,
                  aspectRatio: 1,
                  borderRadius: 6,
                  borderWidth: 1,
                  borderColor: "rgba(255,255,255,0.05)",
                  backgroundColor: moodColor(c.mood),
                }}
              />
            ))}
          </View>
        ))}
      </View>
    </Card>
  );
}
