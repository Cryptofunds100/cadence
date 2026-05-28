import { CloudOff } from "lucide-react-native";
import { ActivityIndicator, Text, View } from "react-native";

import { GridBackground } from "./GridBackground";
import { NeonButton } from "./NeonButton";

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return (
    <GridBackground>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 12 }}>
        <ActivityIndicator color="#22d3ee" />
        <Text className="text-slate-400 text-xs uppercase tracking-[3px]">
          {label}
        </Text>
      </View>
    </GridBackground>
  );
}

export function ErrorState({
  message = "Couldn't reach your data. Check your connection.",
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <GridBackground>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 16 }}>
        <View className="w-14 h-14 rounded-2xl border border-rose-400/30 bg-rose-500/10 items-center justify-center">
          <CloudOff size={26} color="#fda4af" />
        </View>
        <Text className="text-slate-300 text-base text-center leading-relaxed">
          {message}
        </Text>
        {onRetry ? (
          <View style={{ width: 200 }}>
            <NeonButton variant="cyan" onPress={onRetry}>
              Try again
            </NeonButton>
          </View>
        ) : null}
      </View>
    </GridBackground>
  );
}
