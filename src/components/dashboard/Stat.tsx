import { type LucideIcon } from "lucide-react-native";
import { Text, View } from "react-native";

export function Stat({
  label,
  value,
  icon: Icon,
  accent,
  suffix = "",
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  accent: "cyan" | "amber";
  suffix?: string;
}) {
  const border =
    accent === "amber" ? "border-amber-400/20" : "border-cyan-400/20";
  const bg = accent === "amber" ? "bg-amber-500/5" : "bg-cyan-500/5";
  const color = accent === "amber" ? "#fcd34d" : "#67e8f9";
  return (
    <View className={`rounded-xl border p-3 flex-1 ${border} ${bg}`}>
      <View className="flex-row items-center justify-between">
        <Icon size={14} color={color} style={{ opacity: 0.7 }} />
        <Text
          className="text-white text-2xl font-light"
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {value}
          <Text className="text-slate-400 text-sm">{suffix}</Text>
        </Text>
      </View>
      <Text className="text-[10px] uppercase tracking-[2px] mt-1 text-slate-400">
        {label}
      </Text>
    </View>
  );
}
