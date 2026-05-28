import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from "expo-speech-recognition";
import { Mic } from "lucide-react-native";
import { useState } from "react";
import { Pressable } from "react-native";

import { TranscriptionOverlay } from "./TranscriptionOverlay";

export interface MicButtonProps {
  onTranscript: (text: string) => void;
  size?: number;
}

export default function MicButtonImpl({
  onTranscript,
  size = 18,
}: MicButtonProps) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);

  useSpeechRecognitionEvent("result", (e) => {
    const text = e.results[0]?.transcript ?? "";
    setTranscript(text);
  });
  useSpeechRecognitionEvent("error", (e) => {
    setError(e.message || "Speech recognition failed.");
  });
  useSpeechRecognitionEvent("end", () => {
    // Listening stopped naturally; keep overlay open so the user can confirm.
  });

  const begin = async () => {
    setError(null);
    setTranscript("");
    const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!perm.granted) {
      setError("Microphone & speech permission denied.");
      setListening(true);
      return;
    }
    setListening(true);
    ExpoSpeechRecognitionModule.start({
      lang: "en-US",
      interimResults: true,
      continuous: false,
    });
  };

  const finish = () => {
    try {
      ExpoSpeechRecognitionModule.stop();
    } catch {
      // already stopped
    }
    if (transcript.trim()) onTranscript(transcript.trim());
    setListening(false);
    setTranscript("");
    setError(null);
  };

  const cancel = () => {
    try {
      ExpoSpeechRecognitionModule.abort();
    } catch {
      // already stopped
    }
    setListening(false);
    setTranscript("");
    setError(null);
  };

  return (
    <>
      <Pressable
        onPress={begin}
        hitSlop={8}
        className="w-9 h-9 rounded-lg border border-cyan-400/30 bg-cyan-500/10 items-center justify-center"
        style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      >
        <Mic size={size} color="#67e8f9" />
      </Pressable>
      <TranscriptionOverlay
        visible={listening}
        transcript={transcript}
        error={error}
        onFinish={finish}
        onCancel={cancel}
      />
    </>
  );
}
