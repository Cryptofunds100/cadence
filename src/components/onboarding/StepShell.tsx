import { type ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlowOrb } from "@/components/ui/GlowOrb";
import { GridBackground } from "@/components/ui/GridBackground";

const TOTAL_STEPS = 3;

export function StepShell({
  step,
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}: {
  step: number;
  eyebrow: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <GridBackground>
      <SafeAreaView style={{ flex: 1 }}>
        <View className="flex-1 px-5">
          {/* progress dots */}
          <View className="flex-row gap-2 mt-4 mb-6">
            {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
              <View
                key={i}
                className={`h-1.5 flex-1 rounded-full ${
                  i < step ? "bg-cyan-400" : "bg-white/10"
                }`}
              />
            ))}
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24 }}
          >
            <GlowOrb color="cyan" size={240} style={{ top: -40, left: -80 }} />
            <Text className="text-cyan-300/70 text-xs uppercase tracking-[3px] mb-2">
              {eyebrow}
            </Text>
            <Text className="text-white text-3xl font-light tracking-tight leading-tight">
              {title}
            </Text>
            {subtitle ? (
              <Text className="text-slate-400 text-sm mt-2 leading-relaxed">
                {subtitle}
              </Text>
            ) : null}

            <View className="mt-6">{children}</View>
          </ScrollView>

          <View className="pb-4 pt-2">{footer}</View>
        </View>
      </SafeAreaView>
    </GridBackground>
  );
}
