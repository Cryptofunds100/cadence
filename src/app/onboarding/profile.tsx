import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { Camera, User } from "lucide-react-native";
import { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";

import { StepShell } from "@/components/onboarding/StepShell";
import { Field } from "@/components/ui/Field";
import { NeonButton } from "@/components/ui/NeonButton";
import { useAuthStore } from "@/lib/auth";
import { useOnboardingDraft } from "@/lib/onboarding";
import { uploadAvatar } from "@/lib/profile";

export default function OnboardingProfile() {
  const router = useRouter();
  const userId = useAuthStore((s) => s.session?.user.id);
  const { displayName, avatarUrl, setDraft } = useOnboardingDraft();
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pickAvatar = async () => {
    setError(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setError("Photo permission is needed to pick an avatar.");
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (result.canceled || !result.assets[0] || !userId) return;
    try {
      setUploading(true);
      const url = await uploadAvatar(userId, result.assets[0].uri);
      setDraft({ avatarUrl: url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Avatar upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const canContinue = displayName.trim().length > 0;

  return (
    <StepShell
      step={1}
      eyebrow="Step 1 of 3"
      title="What should we call you?"
      subtitle="This is how you'll show up in the cockpit. An avatar is optional."
      footer={
        <NeonButton
          variant="cyan"
          disabled={!canContinue}
          onPress={() => router.push("/onboarding/identity")}
        >
          Continue
        </NeonButton>
      }
    >
      <View className="items-center mb-6">
        <Pressable onPress={pickAvatar} disabled={uploading}>
          <View
            className="w-24 h-24 rounded-full border border-cyan-400/40 bg-cyan-500/10 items-center justify-center overflow-hidden"
            style={{ opacity: uploading ? 0.5 : 1 }}
          >
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
            ) : (
              <User size={36} color="#67e8f9" />
            )}
          </View>
          <View className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-cyan-500 items-center justify-center border-2 border-[#04060f]">
            <Camera size={15} color="#04060f" />
          </View>
        </Pressable>
        <Text className="text-slate-500 text-xs mt-2">
          {uploading ? "Uploading…" : "Tap to add a photo"}
        </Text>
      </View>

      <Field
        label="Display name"
        value={displayName}
        onChangeText={(t) => setDraft({ displayName: t })}
        placeholder="e.g. Myles"
        autoCapitalize="words"
        maxLength={40}
      />

      {error ? (
        <Text className="text-rose-300 text-xs mt-2">{error}</Text>
      ) : null}
    </StepShell>
  );
}
