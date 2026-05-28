import { useState } from "react";
import { Text, TextInput, View, type TextInputProps } from "react-native";

import { MicButton } from "@/components/voice/MicButton";

interface FieldProps extends Omit<TextInputProps, "style"> {
  label?: string;
  /** When set, a mic button appears and appends recognized speech. */
  onVoiceTranscript?: (text: string) => void;
}

export function Field({ label, onVoiceTranscript, ...inputProps }: FieldProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View>
      {label ? (
        <Text className="text-slate-400 text-xs uppercase tracking-[3px] mb-1">
          {label}
        </Text>
      ) : null}
      <View className="flex-row items-center gap-2">
        <TextInput
          placeholderTextColor="#64748b"
          {...inputProps}
          onFocus={(e) => {
            setFocused(true);
            inputProps.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            inputProps.onBlur?.(e);
          }}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.3)",
            borderWidth: 1,
            borderColor: focused
              ? "rgba(34,211,238,0.5)"
              : "rgba(255,255,255,0.1)",
            borderRadius: 10,
            paddingHorizontal: 12,
            paddingVertical: 10,
            color: "#ffffff",
            fontSize: 15,
          }}
        />
        {onVoiceTranscript ? (
          <MicButton onTranscript={onVoiceTranscript} />
        ) : null}
      </View>
    </View>
  );
}
