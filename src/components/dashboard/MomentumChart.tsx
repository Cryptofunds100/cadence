import { useMemo } from "react";
import { Text, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient,
  Path,
  Stop,
  Text as SvgText,
} from "react-native-svg";

import { Card } from "@/components/ui/Card";
import { GlowOrb } from "@/components/ui/GlowOrb";
import { momentumSeries, type Habit, type Logs } from "@/lib/stats";

export function MomentumChart({
  habits,
  logs,
}: {
  habits: Habit[];
  logs: Logs;
}) {
  const series = useMemo(
    () => momentumSeries(habits, logs, 30),
    [habits, logs],
  );
  const w = 600;
  const h = 160;
  const pad = 12;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  const points = series.map((s, i) => {
    const x = pad + (i / (series.length - 1)) * innerW;
    const y = pad + innerH - (s.pct / 100) * innerH;
    return { x, y, pct: s.pct };
  });

  const path = points.length
    ? points.reduce((acc, p, i) => {
        if (i === 0) return `M ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
        const prev = points[i - 1];
        const cx = (prev.x + p.x) / 2;
        return `${acc} Q ${cx.toFixed(1)} ${prev.y.toFixed(1)}, ${cx.toFixed(1)} ${((prev.y + p.y) / 2).toFixed(1)} T ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      }, "")
    : "";

  const fillPath = path
    ? `${path} L ${points[points.length - 1].x.toFixed(1)} ${(pad + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(pad + innerH).toFixed(1)} Z`
    : "";

  const last = points[points.length - 1];

  return (
    <Card glow className="p-5 overflow-hidden">
      <GlowOrb color="cyan" size={224} style={{ top: -64, right: -64 }} />
      <View className="flex-row items-center justify-between mb-3">
        <View>
          <Text className="text-cyan-300/70 text-xs uppercase tracking-[3px]">
            Momentum curve
          </Text>
          <Text className="text-white text-lg font-medium">
            30-day completion
          </Text>
        </View>
        <Text className="text-slate-400 text-xs">
          Today ·{" "}
          <Text
            className="text-cyan-200 font-medium"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {last ? `${last.pct}%` : "—"}
          </Text>
        </Text>
      </View>

      <View>
        <Svg
          width="100%"
          height={170}
          viewBox={`0 0 ${w} ${h}`}
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id="mFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#06b6d4" stopOpacity={0.45} />
              <Stop offset="1" stopColor="#06b6d4" stopOpacity={0} />
            </LinearGradient>
            <LinearGradient id="mStroke" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#06b6d4" />
              <Stop offset="1" stopColor="#fbbf24" />
            </LinearGradient>
          </Defs>
          {[0, 25, 50, 75, 100].map((v) => {
            const y = pad + innerH - (v / 100) * innerH;
            return (
              <Line
                key={v}
                x1={pad}
                x2={pad + innerW}
                y1={y}
                y2={y}
                stroke="rgba(255,255,255,0.05)"
                strokeDasharray="2 4"
              />
            );
          })}
          {fillPath ? <Path d={fillPath} fill="url(#mFill)" /> : null}
          {path ? (
            <Path
              d={path}
              fill="none"
              stroke="url(#mStroke)"
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          ) : null}
          {last ? (
            <>
              <Circle cx={last.x} cy={last.y} r={6} fill="rgba(6,182,212,0.2)" />
              <Circle cx={last.x} cy={last.y} r={3} fill="#22d3ee" />
            </>
          ) : null}
          <SvgText x={pad + innerW - 2} y={pad + 8} fill="rgba(255,255,255,0.25)" fontSize={9} textAnchor="end">
            100
          </SvgText>
        </Svg>
        <View className="flex-row justify-between mt-1">
          <Text className="text-slate-500 text-xs">30d ago</Text>
          <Text className="text-slate-500 text-xs">15d</Text>
          <Text className="text-slate-500 text-xs">Today</Text>
        </View>
      </View>
    </Card>
  );
}
