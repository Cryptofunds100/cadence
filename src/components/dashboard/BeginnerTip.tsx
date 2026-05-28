import { Info } from "lucide-react-native";
import { Text, View } from "react-native";

import { Card } from "@/components/ui/Card";

const TIPS: Record<number, string> = {
  0: "Start with one habit you'd want to do even on a bad day. Add a second only after week one feels automatic.",
  1: "Hold this for a week before adding more. Identity, not output, is the goal.",
  2: "One more brings you into the 3-habit zone where compounding starts to show.",
};

export function BeginnerTip({ habitCount }: { habitCount: number }) {
  if (habitCount >= 3 && habitCount <= 5) return null;
  const tip =
    habitCount > 5
      ? "Beyond 5 habits, willpower fragments and adherence collapses across all of them. Consolidate."
      : TIPS[habitCount];
  return (
    <Card className="p-4">
      <View className="flex-row gap-3">
        <View className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-400/30 items-center justify-center">
          <Info size={16} color="#67e8f9" />
        </View>
        <Text className="flex-1 text-slate-300 text-xs leading-relaxed">
          <Text className="text-cyan-200 font-medium">Beginner tip · </Text>
          {tip}
        </Text>
      </View>
    </Card>
  );
}
