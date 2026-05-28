import "../global.css";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as Notifications from "expo-notifications";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { GridBackground } from "@/components/ui/GridBackground";
import { useAuthListener, useAuthStore } from "@/lib/auth";
import { configureNotifications } from "@/lib/notifications";
import { isOnboarded, useProfile } from "@/lib/profile";

const queryClient = new QueryClient();

configureNotifications();

/** Deep-link a notification tap to the dashboard check-in. */
function useNotificationDeepLink() {
  const router = useRouter();
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const url = response.notification.request.content.data?.url;
        if (typeof url === "string") router.replace(url as never);
      },
    );
    return () => sub.remove();
  }, [router]);
}

function useProtectedRoute() {
  const session = useAuthStore((s) => s.session);
  const initialized = useAuthStore((s) => s.initialized);
  const { data: profile, isLoading: profileLoading } = useProfile();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!initialized) return;
    const inAuth = segments[0] === "(auth)";
    const inOnboarding = segments[0] === "onboarding";

    if (!session) {
      if (!inAuth) router.replace("/sign-in");
      return;
    }
    // Signed in — wait for the profile before deciding onboarding state.
    if (profileLoading) return;
    if (!isOnboarded(profile)) {
      if (!inOnboarding) router.replace("/onboarding/profile");
    } else if (inAuth || inOnboarding) {
      router.replace("/");
    }
  }, [session, initialized, profile, profileLoading, segments, router]);
}

function RootNavigator() {
  const initialized = useAuthStore((s) => s.initialized);
  useAuthListener();
  useProtectedRoute();
  useNotificationDeepLink();

  if (!initialized) {
    return (
      <GridBackground>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color="#22d3ee" />
        </View>
      </GridBackground>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: "#04060f" },
      }}
    />
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="light" />
        <RootNavigator />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
