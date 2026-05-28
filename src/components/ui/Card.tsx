import { BlurView } from "expo-blur";
import { type ReactNode } from "react";
import { View, type ViewStyle } from "react-native";

type GlowColor = "cyan" | "amber";

/**
 * Glassmorphism card — RN port of the web `Card`:
 *   backdrop-blur-xl bg-white/5 border border-white/10, rounded-2xl,
 *   optional cyan/amber glow shadow on highlighted cards.
 */
export function Card({
  children,
  className = "",
  glow = false,
  glowColor = "cyan",
}: {
  children: ReactNode;
  className?: string;
  glow?: boolean;
  glowColor?: GlowColor;
}) {
  const glowStyle: ViewStyle = glow
    ? {
        shadowColor: glowColor === "amber" ? "#fbbf24" : "#06b6d4",
        shadowOpacity: 0.3,
        shadowRadius: 24,
        shadowOffset: { width: 0, height: 8 },
        borderColor:
          glowColor === "amber"
            ? "rgba(251,191,36,0.18)"
            : "rgba(6,182,212,0.22)",
      }
    : {};

  return (
    <View
      style={[
        { borderRadius: 16, overflow: "hidden", borderWidth: 1 },
        { borderColor: "rgba(255,255,255,0.1)" },
        glowStyle,
      ]}
    >
      <BlurView
        intensity={30}
        tint="dark"
        style={{ borderRadius: 16, overflow: "hidden" }}
      >
        <View
          className={`bg-white/5 ${className}`}
          style={{ borderRadius: 16 }}
        >
          {children}
        </View>
      </BlurView>
    </View>
  );
}
