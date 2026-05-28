import * as AppleAuthentication from "expo-apple-authentication";
import { useEffect, useState } from "react";
import { Platform } from "react-native";

import { signInWithApple } from "@/lib/auth";

/**
 * Native "Sign in with Apple" button. Renders only on iOS where the API is
 * available; a no-op elsewhere. The Apple provider must be enabled in Supabase
 * and the app run as a dev/standalone build (not Expo Go) for this to work.
 */
export function AppleButton({
  onError,
}: {
  onError?: (message: string) => void;
}) {
  const [available, setAvailable] = useState(false);

  useEffect(() => {
    if (Platform.OS !== "ios") return;
    void AppleAuthentication.isAvailableAsync().then(setAvailable);
  }, []);

  if (Platform.OS !== "ios" || !available) return null;

  return (
    <AppleAuthentication.AppleAuthenticationButton
      buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
      buttonStyle={
        AppleAuthentication.AppleAuthenticationButtonStyle.WHITE_OUTLINE
      }
      cornerRadius={12}
      style={{ height: 44, width: "100%" }}
      onPress={() => {
        void signInWithApple().catch((err: unknown) => {
          onError?.(err instanceof Error ? err.message : "Apple sign-in failed.");
        });
      }}
    />
  );
}
