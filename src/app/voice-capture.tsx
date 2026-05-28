import { useRouter } from "expo-router";
import { ChevronLeft, MicOff } from "lucide-react-native";
import { lazy, Suspense } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { GridBackground } from "@/components/ui/GridBackground";
import { isVoiceAvailable } from "@/lib/voice";

// Lazy so expo-speech-recognition only evaluates in a build that has it.
const VoiceCaptureImpl = lazy(
  () => import("@/components/voice/VoiceCaptureImpl"),
);

export default function VoiceCaptureScreen() {
  const router = useRouter();

  if (!isVoiceAvailable()) {
    return (
      <GridBackground>
        <SafeAreaView style={{ flex: 1 }} edges={["top"]}>
          <View className="flex-row items-center gap-2 px-4 py-3">
            <Pressable onPress={() => router.back()} hitSlop={8} className="p-1">
              <ChevronLeft size={24} color="#e2e8f0" />
            </Pressable>
            <Text className="text-white text-xl font-medium">Quick capture</Text>
          </View>
          <View className="flex-1 items-center justify-center px-10">
            <MicOff size={40} color="#64748b" />
            <Text className="text-slate-300 text-base text-center mt-4">
              Voice capture needs the installed app build.
            </Text>
            <Text className="text-slate-500 text-sm text-center mt-2 leading-relaxed">
              On-device speech recognition isn't available in Expo Go. It'll work
              in the dev/TestFlight build.
            </Text>
          </View>
        </SafeAreaView>
      </GridBackground>
    );
  }

  return (
    <Suspense
      fallback={
        <GridBackground>
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator color="#22d3ee" />
          </View>
        </GridBackground>
      }
    >
      <VoiceCaptureImpl />
    </Suspense>
  );
}
