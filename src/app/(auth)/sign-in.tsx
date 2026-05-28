import { Link } from "expo-router";
import { Sparkles } from "lucide-react-native";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AppleButton } from "@/components/auth/AppleButton";
import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { GlowOrb } from "@/components/ui/GlowOrb";
import { GridBackground } from "@/components/ui/GridBackground";
import { NeonButton } from "@/components/ui/NeonButton";
import { sendMagicLink } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const onSignIn = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (err) setError(err.message);
    setLoading(false);
  };

  const onMagicLink = async () => {
    if (!email) {
      setError("Enter your email first.");
      return;
    }
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      await sendMagicLink(email);
      setNotice("Magic link sent — check your email.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send link.");
    }
    setLoading(false);
  };

  return (
    <GridBackground>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1, justifyContent: "center", padding: 20 }}
        >
          <View className="flex-row items-center gap-2 mb-4 justify-center">
            <Sparkles size={16} color="#67e8f9" />
            <Text className="text-cyan-300/80 text-xs uppercase tracking-[3px]">
              Welcome back
            </Text>
          </View>

          <Card glow className="p-6 overflow-hidden">
            <GlowOrb color="cyan" size={220} style={{ top: -60, left: -60 }} />
            <Text className="text-white text-2xl font-light mb-5">Sign in</Text>

            <View className="gap-3">
              <Field
                label="Email"
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
              />
              <Field
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                secureTextEntry
                autoComplete="current-password"
              />

              {error ? (
                <Text className="text-rose-300 text-xs">{error}</Text>
              ) : null}
              {notice ? (
                <Text className="text-emerald-300 text-xs">{notice}</Text>
              ) : null}

              <View className="mt-2">
                <NeonButton
                  variant="cyan"
                  onPress={onSignIn}
                  disabled={loading || !email || !password}
                >
                  {loading ? "Signing in…" : "Sign in"}
                </NeonButton>
              </View>

              <NeonButton
                variant="ghost"
                onPress={onMagicLink}
                disabled={loading}
              >
                Email me a magic link
              </NeonButton>

              <AppleButton onError={setError} />
            </View>
          </Card>

          <View className="flex-row justify-center gap-1 mt-5">
            <Text className="text-slate-400 text-sm">New here?</Text>
            <Link href="/sign-up" className="text-cyan-300 text-sm">
              Create an account
            </Link>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GridBackground>
  );
}
