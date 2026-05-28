import { Link } from "expo-router";
import { Sparkles } from "lucide-react-native";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { Card } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { GlowOrb } from "@/components/ui/GlowOrb";
import { GridBackground } from "@/components/ui/GridBackground";
import { NeonButton } from "@/components/ui/NeonButton";
import { supabase } from "@/lib/supabase";

export default function SignUp() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const onSignUp = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (err) {
      setError(err.message);
    } else if (!data.session) {
      // Email confirmation is enabled — no session returned yet.
      setNotice("Check your email to confirm your account, then sign in.");
    }
    // If a session is returned, the auth listener redirects automatically.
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
            <Sparkles size={16} color="#fbbf24" />
            <Text className="text-amber-300/80 text-xs uppercase tracking-[3px]">
              Start becoming
            </Text>
          </View>

          <Card glow glowColor="amber" className="p-6 overflow-hidden">
            <GlowOrb color="amber" size={220} style={{ top: -60, right: -60 }} />
            <Text className="text-white text-2xl font-light mb-5">
              Create account
            </Text>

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
                placeholder="At least 6 characters"
                secureTextEntry
                autoComplete="new-password"
              />

              {error ? (
                <Text className="text-rose-300 text-xs">{error}</Text>
              ) : null}
              {notice ? (
                <Text className="text-emerald-300 text-xs">{notice}</Text>
              ) : null}

              <View className="mt-2">
                <NeonButton
                  variant="amber"
                  onPress={onSignUp}
                  disabled={loading || !email || password.length < 6}
                >
                  {loading ? "Creating…" : "Create account"}
                </NeonButton>
              </View>
            </View>
          </Card>

          <View className="flex-row justify-center gap-1 mt-5">
            <Text className="text-slate-400 text-sm">Already have an account?</Text>
            <Link href="/sign-in" className="text-cyan-300 text-sm">
              Sign in
            </Link>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </GridBackground>
  );
}
