import { Check, Edit3, Sparkles, TrendingDown, TrendingUp, X } from "lucide-react-native";
import { useEffect, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { Card } from "@/components/ui/Card";
import { GlowOrb } from "@/components/ui/GlowOrb";
import { NeonButton } from "@/components/ui/NeonButton";
import { MicButton } from "@/components/voice/MicButton";
import { niceDate } from "@/lib/stats";

export function IdentityBar({
  identity,
  setIdentity,
  momentum,
  trend,
  identityCount,
}: {
  identity: string;
  setIdentity: (v: string) => void;
  momentum: number;
  trend: number;
  identityCount: number;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(identity);
  useEffect(() => setDraft(identity), [identity]);

  return (
    <Card glow className="p-5 overflow-hidden">
      <GlowOrb color="cyan" size={224} style={{ top: -80, left: -80 }} />
      <GlowOrb color="amber" size={224} style={{ bottom: -80, right: -80 }} />

      <View className="flex-row items-center gap-2 mb-2">
        <Sparkles size={12} color="#67e8f9" />
        <Text className="text-cyan-300/70 text-xs uppercase tracking-[3px]">
          Who I'm becoming
        </Text>
      </View>

      {editing ? (
        <View className="flex-row gap-2 items-center">
          <TextInput
            value={draft}
            onChangeText={setDraft}
            autoFocus
            maxLength={120}
            placeholder="A person who…"
            placeholderTextColor="#64748b"
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.3)",
              borderWidth: 1,
              borderColor: "rgba(34,211,238,0.3)",
              borderRadius: 10,
              paddingHorizontal: 12,
              paddingVertical: 8,
              color: "#fff",
              fontSize: 16,
            }}
          />
          <MicButton
            onTranscript={(t) => setDraft((p) => (p ? `${p} ${t}` : t))}
          />
          <NeonButton
            variant="cyan"
            onPress={() => {
              setIdentity(draft.trim() || identity);
              setEditing(false);
            }}
          >
            <Check size={16} color="#a5f3fc" />
          </NeonButton>
          <NeonButton
            variant="ghost"
            onPress={() => {
              setDraft(identity);
              setEditing(false);
            }}
          >
            <X size={16} color="#cbd5e1" />
          </NeonButton>
        </View>
      ) : (
        <Pressable onPress={() => setEditing(true)}>
          <Text className="text-white text-2xl font-light tracking-tight leading-tight">
            {identity}
            <Text> </Text>
            <Edit3 size={15} color="#64748b" />
          </Text>
        </Pressable>
      )}

      <Text className="text-slate-400 text-sm mt-2">
        {niceDate()}
        <Text className="text-slate-700">  |  </Text>
        You proved your identity{" "}
        <Text className="text-amber-300 font-semibold">{identityCount}</Text>{" "}
        times this week
      </Text>

      <View className="mt-4 self-start px-5 py-3 rounded-xl border border-cyan-400/30 bg-cyan-500/10">
        <Text className="text-cyan-300/80 text-xs uppercase tracking-[3px]">
          Momentum · 30d
        </Text>
        <View className="flex-row items-baseline gap-2 mt-0.5">
          <Text
            className="text-white text-3xl font-semibold"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {momentum}
          </Text>
          <Text className="text-cyan-300 text-sm">%</Text>
          {trend > 0.05 ? <TrendingUp size={16} color="#34d399" /> : null}
          {trend < -0.05 ? <TrendingDown size={16} color="#fb7185" /> : null}
        </View>
      </View>
    </Card>
  );
}
