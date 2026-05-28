import { type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

/**
 * Faithful RN port of the web `GRID_BG`:
 *   radial cyan glow (top-left) + radial amber glow (bottom-right)
 *   over a vertical navy gradient (#04060f -> #050818).
 */
export function GridBackground({ children }: { children?: ReactNode }) {
  return (
    <View style={StyleSheet.absoluteFill}>
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id="navy" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#04060f" />
            <Stop offset="1" stopColor="#050818" />
          </LinearGradient>
          <RadialGradient id="cyanGlow" cx="0%" cy="0%" r="60%">
            <Stop offset="0" stopColor="#06b6d4" stopOpacity={0.1} />
            <Stop offset="0.5" stopColor="#06b6d4" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="amberGlow" cx="100%" cy="100%" r="60%">
            <Stop offset="0" stopColor="#fbbf24" stopOpacity={0.06} />
            <Stop offset="0.5" stopColor="#fbbf24" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#navy)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#cyanGlow)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#amberGlow)" />
      </Svg>
      {children}
    </View>
  );
}
