import { lazy, Suspense } from "react";

import { isVoiceAvailable } from "@/lib/voice";
import type { MicButtonProps } from "./MicButtonImpl";

// Lazy so expo-speech-recognition's native module is only evaluated in a
// build where it actually exists (never in Expo Go / web).
const Impl = lazy(() => import("./MicButtonImpl"));

/**
 * Mic affordance for any free-text field. Renders nothing where on-device
 * speech recognition isn't available, so manual typing is always the path.
 */
export function MicButton(props: MicButtonProps) {
  if (!isVoiceAvailable()) return null;
  return (
    <Suspense fallback={null}>
      <Impl {...props} />
    </Suspense>
  );
}
