import { LinearGradient } from "expo-linear-gradient";
import { type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

export type NeonVariant = "cyan" | "amber" | "ghost" | "danger";

const VARIANTS: Record<
  NeonVariant,
  { colors: [string, string]; border: string; text: string }
> = {
  cyan: {
    colors: ["rgba(6,182,212,0.20)", "rgba(59,130,246,0.10)"],
    border: "rgba(34,211,238,0.40)",
    text: "#a5f3fc",
  },
  amber: {
    colors: ["rgba(245,158,11,0.20)", "rgba(249,115,22,0.10)"],
    border: "rgba(251,191,36,0.40)",
    text: "#fde68a",
  },
  ghost: {
    colors: ["rgba(255,255,255,0.05)", "rgba(255,255,255,0)"],
    border: "rgba(255,255,255,0.10)",
    text: "#cbd5e1",
  },
  danger: {
    colors: ["rgba(244,63,94,0.15)", "rgba(239,68,68,0.05)"],
    border: "rgba(251,113,133,0.30)",
    text: "#fecdd3",
  },
};

export function NeonButton({
  children,
  onPress,
  variant = "cyan",
  disabled = false,
}: {
  children: ReactNode;
  onPress?: () => void;
  variant?: NeonVariant;
  disabled?: boolean;
}) {
  const v = VARIANTS[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => ({
        opacity: disabled ? 0.4 : 1,
        transform: [{ scale: pressed ? 0.95 : 1 }],
        borderRadius: 12,
      })}
    >
      <LinearGradient
        colors={v.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          borderRadius: 12,
          borderWidth: 1,
          borderColor: v.border,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            paddingHorizontal: 16,
            paddingVertical: 8,
          }}
        >
          {typeof children === "string" ? (
            <Text
              style={{ color: v.text, fontSize: 14, fontWeight: "500" }}
            >
              {children}
            </Text>
          ) : (
            children
          )}
        </View>
      </LinearGradient>
    </Pressable>
  );
}
