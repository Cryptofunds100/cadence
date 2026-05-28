import { View, type ViewStyle } from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";

type OrbColor = "cyan" | "amber";

/**
 * RN port of the web `GlowOrb`: a soft radial glow circle.
 * Position/size via the `style` prop (absolute positioning).
 */
export function GlowOrb({
  color = "cyan",
  size = 288,
  style,
}: {
  color?: OrbColor;
  size?: number;
  style?: ViewStyle;
}) {
  const stop = color === "amber" ? "#fbbf24" : "#06b6d4";
  return (
    <View
      pointerEvents="none"
      style={[{ position: "absolute", width: size, height: size }, style]}
    >
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <RadialGradient id={`orb-${color}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={stop} stopOpacity={0.25} />
            <Stop offset="0.7" stopColor={stop} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx="50" cy="50" r="50" fill={`url(#orb-${color})`} />
      </Svg>
    </View>
  );
}
