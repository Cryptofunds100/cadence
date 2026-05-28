import { Mic, X } from "lucide-react-native";
import { useEffect, useRef } from "react";
import { Animated, Modal, Pressable, Text, View } from "react-native";

import { NeonButton } from "@/components/ui/NeonButton";

export function TranscriptionOverlay({
  visible,
  transcript,
  error,
  onFinish,
  onCancel,
}: {
  visible: boolean;
  transcript: string;
  error: string | null;
  onFinish: () => void;
  onCancel: () => void;
}) {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!visible) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.25, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [visible, pulse]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(4,6,15,0.92)",
          alignItems: "center",
          justifyContent: "center",
          padding: 28,
        }}
      >
        <Pressable
          onPress={onCancel}
          hitSlop={10}
          style={{ position: "absolute", top: 56, right: 24 }}
        >
          <X size={26} color="#94a3b8" />
        </Pressable>

        <Animated.View
          style={{
            width: 96,
            height: 96,
            borderRadius: 48,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1,
            borderColor: "rgba(34,211,238,0.5)",
            backgroundColor: "rgba(6,182,212,0.15)",
            transform: [{ scale: pulse }],
          }}
        >
          <Mic size={40} color="#67e8f9" />
        </Animated.View>

        <Text className="text-cyan-300/70 text-xs uppercase tracking-[3px] mt-8">
          {error ? "Couldn't hear that" : "Listening…"}
        </Text>

        <Text
          className="text-white text-xl font-light text-center mt-3 leading-relaxed"
          style={{ minHeight: 60 }}
        >
          {error
            ? error
            : transcript
              ? transcript
              : "Start speaking — your words appear here."}
        </Text>

        <View className="mt-10 w-full" style={{ maxWidth: 320 }}>
          <NeonButton variant="cyan" onPress={onFinish}>
            {transcript ? "Use this" : "Done"}
          </NeonButton>
        </View>
      </View>
    </Modal>
  );
}
