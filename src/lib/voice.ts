import Constants, { ExecutionEnvironment } from "expo-constants";
import { Platform } from "react-native";

/**
 * On-device speech recognition (expo-speech-recognition) is a native module
 * that is NOT present in Expo Go or on web. We only treat voice as available
 * in a real dev/standalone build so the native module is never evaluated
 * elsewhere (the MicButton lazy-imports its impl only when this is true).
 */
export function isVoiceAvailable(): boolean {
  if (Platform.OS === "web") return false;
  return Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
}
