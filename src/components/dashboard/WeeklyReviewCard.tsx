import { Brain, Loader2, RefreshCw, Target } from "lucide-react-native";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import { Card } from "@/components/ui/Card";
import { GlowOrb } from "@/components/ui/GlowOrb";
import { buildLocalReview, requestAiReview } from "@/lib/ai-review";
import type { Habit, Logs } from "@/lib/stats";
import { useSaveReview, useWeeklyReview } from "@/lib/storage";

/** Renders **bold** spans within a line. */
function renderBold(s: string) {
  const parts = s.split(/(\*\*.+?\*\*)/g).filter(Boolean);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) {
      return (
        <Text key={i} className="text-white font-semibold">
          {p.slice(2, -2)}
        </Text>
      );
    }
    return <Fragment key={i}>{p}</Fragment>;
  });
}

function MarkdownLite({ text }: { text: string }) {
  const lines = text.split(/\n/);
  return (
    <View className="gap-2">
      {lines.map((line, i) => {
        if (line.startsWith("## ")) {
          return (
            <Text
              key={i}
              className="text-cyan-300 text-xs uppercase tracking-[3px] mt-3"
            >
              {line.slice(3)}
            </Text>
          );
        }
        if (line.startsWith("- ")) {
          return (
            <View key={i} className="flex-row gap-2">
              <Text className="text-cyan-400">›</Text>
              <Text className="text-slate-300 text-sm flex-1 leading-relaxed">
                {renderBold(line.slice(2))}
              </Text>
            </View>
          );
        }
        if (!line.trim()) return <View key={i} style={{ height: 2 }} />;
        return (
          <Text key={i} className="text-slate-200 text-sm leading-relaxed">
            {renderBold(line)}
          </Text>
        );
      })}
    </View>
  );
}

export function WeeklyReviewCard({
  habits,
  logs,
  identity,
}: {
  habits: Habit[];
  logs: Logs;
  identity: string;
}) {
  const { data: review, isLoading } = useWeeklyReview();
  const saveReview = useSaveReview();
  const [generating, setGenerating] = useState(false);
  const autoTriggered = useRef(false);

  const isSunday = new Date().getDay() === 0;

  const generate = async () => {
    if (generating) return;
    setGenerating(true);
    try {
      // Prefer Claude (server-side); fall back to the deterministic local review.
      let content: string;
      let source: "ai" | "local";
      try {
        content = await requestAiReview(habits, logs, identity);
        source = "ai";
      } catch {
        content = buildLocalReview(habits, logs, identity);
        source = "local";
      }
      await saveReview.mutateAsync({ content, source });
    } finally {
      setGenerating(false);
    }
  };

  // Sunday auto-trigger: first open on a Sunday with data and no review yet.
  useEffect(() => {
    if (autoTriggered.current) return;
    if (isSunday && !isLoading && !review && habits.length > 0) {
      autoTriggered.current = true;
      void generate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSunday, isLoading, review, habits.length]);

  const challenge = useMemo(() => {
    if (!review?.content) return null;
    const m = review.content.match(
      /## This week's micro-challenge\s*([\s\S]*?)(?=\n##|$)/,
    );
    return m ? m[1].trim().replace(/\*\*/g, "") : null;
  }, [review]);

  return (
    <Card glow glowColor="amber" className="p-5 overflow-hidden">
      <GlowOrb color="amber" size={224} style={{ top: -80, right: -40 }} />
      <View className="flex-row items-center justify-between mb-3">
        <View>
          <View className="flex-row items-center gap-2">
            <Brain size={12} color="#fcd34d" />
            <Text className="text-amber-300/80 text-xs uppercase tracking-[3px]">
              Weekly AI review
            </Text>
          </View>
          <Text className="text-white text-lg font-medium">
            Honest coach
            {isSunday ? (
              <Text className="text-amber-300 text-xs"> · Sunday auto-review</Text>
            ) : null}
          </Text>
        </View>
        <Pressable
          onPress={generate}
          disabled={generating || habits.length === 0}
          className="flex-row items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-400/40 bg-amber-500/10"
          style={{ opacity: generating || habits.length === 0 ? 0.4 : 1 }}
        >
          {generating ? (
            <ActivityIndicator size="small" color="#fcd34d" />
          ) : (
            <RefreshCw size={14} color="#fde68a" />
          )}
          <Text className="text-amber-200 text-xs">
            {review ? "Regenerate" : "Generate"}
          </Text>
        </Pressable>
      </View>

      {!review && !generating ? (
        <Text className="text-slate-400 text-sm">
          {habits.length === 0
            ? "Add a few habits and check in for a few days, then generate your first review."
            : "Tap Generate. The review uses your real numbers — no cheerleading."}
        </Text>
      ) : null}

      {generating ? (
        <View className="flex-row items-center gap-2">
          <Loader2 size={16} color="#fcd34d" />
          <Text className="text-slate-400 text-sm">Reading your data…</Text>
        </View>
      ) : null}

      {review && !generating ? (
        <>
          <MarkdownLite text={review.content} />
          <View className="flex-row items-center justify-between mt-3 pt-3 border-t border-white/10">
            <Text className="text-slate-500 text-xs">
              {new Date(review.generated_at).toLocaleString()}
            </Text>
            <Text className="text-slate-500 text-xs uppercase tracking-[2px]">
              {review.source === "ai" ? "Claude · Sonnet 4.5" : "Local fallback"}
            </Text>
          </View>
          {challenge ? (
            <View className="mt-4 p-3 rounded-xl border border-cyan-400/30 bg-cyan-500/10">
              <View className="flex-row items-center gap-2">
                <Target size={12} color="#67e8f9" />
                <Text className="text-cyan-300/80 text-xs uppercase tracking-[3px]">
                  Upcoming micro-challenge
                </Text>
              </View>
              <Text className="text-cyan-100 text-sm mt-1">{challenge}</Text>
            </View>
          ) : null}
        </>
      ) : null}
    </Card>
  );
}
