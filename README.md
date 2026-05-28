# Cadence — Mobile

The rhythm of becoming. A production iOS + Android habit tracker with a
cockpit/glassmorphism aesthetic.
Expo (managed) + expo-router + NativeWind v4 + Supabase + TanStack Query + Zustand.
A 1:1 port of the web dashboard, plus auth, onboarding, push reminders, voice
input, and a Claude-powered weekly review.

## Stack

- **Framework:** Expo SDK 54, React Native 0.81, TypeScript (strict)
- **Routing:** expo-router (file-based, under `src/app`)
- **Styling:** NativeWind v4 (Tailwind) + `react-native-svg` + `react-native-reanimated`
- **Backend:** Supabase (Postgres + Auth + Storage + Edge Functions)
- **State/data:** Zustand (app state) + TanStack Query (server data, optimistic updates)
- **Notifications:** expo-notifications (daily local reminder)
- **Voice:** expo-speech-recognition (on-device STT) — native builds only
- **AI:** Anthropic Claude via a Supabase Edge Function (key stays server-side)

> **SDK note:** Pinned to **SDK 54** (not 56) so it runs in the App Store
> version of Expo Go on older iOS. Add native modules with `npx expo install`.

## Environment variables

Copy `.env.example` → `.env` and fill in:

```
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon public key>
```

Only the **anon public** key goes in the app. The `service_role` key and the
Anthropic key are **never** in the client — they live as Supabase secrets.

## Supabase setup

1. **Schema + RLS + trigger + storage** — run the SQL in
   `supabase/migrations/` (in order) via the dashboard SQL Editor, or:
   ```
   supabase link --project-ref <ref>
   supabase db push
   ```
   This creates the 7 tables (profiles, habits, daily_logs, mood_logs,
   weekly_reviews, forgiveness_tokens, push_tokens) with row-level security
   scoped to `auth.uid()`, the new-user → profile trigger, and the public
   `avatars` storage bucket with own-folder policies.
   (`supabase/apply_all.sql` is the concatenated convenience file.)

2. **Auth** — email confirmation can be on or off (Authentication → Sign In/Up).
   Apple Sign-In requires enabling the Apple provider + a native build.

3. **Edge Functions** (Claude weekly review + voice parsing):
   ```
   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
   supabase functions deploy weekly-review --use-api
   supabase functions deploy parse-quick-capture --use-api
   ```
   Model: `claude-sonnet-4-5-20250929` (change in the function if needed —
   verify availability via `GET https://api.anthropic.com/v1/models`).
   If no key is set, the app uses its deterministic local-fallback review.

## Run locally

```
npm install
npx expo start          # scan the QR with Expo Go (same Wi-Fi)
```

In **Expo Go** everything works **except** on-device voice (the mic buttons /
"Speak" entry are hidden) — voice needs a native build. Everything else (auth,
onboarding, dashboard, reminders, AI review) works in Expo Go.

## Native / voice build

On-device speech recognition only runs in a real build (not Expo Go):

- **Local (no EAS):** requires full Xcode + CocoaPods (iOS) or Android Studio +
  SDK (Android).
  ```
  npx expo run:ios       # iOS Simulator or a plugged-in iPhone (Apple ID in Xcode)
  npx expo run:android   # Android emulator or device
  ```
- **EAS (cloud):** `eas build --profile development` → install via link/QR
  (no TestFlight needed for a dev build).

## TestFlight / Play internal testing

```
eas build --profile production --platform ios       # then submit to App Store Connect → TestFlight
eas build --profile production --platform android    # AAB for Play internal testing
```
Apple Sign-In on device requires a paid Apple Developer account.

## Project layout

```
src/app/            # routes: (auth), onboarding, index (dashboard), settings, voice-capture
src/components/     # ui/, dashboard/, onboarding/, voice/
src/lib/            # supabase, auth, profile, storage (data + optimistic writes),
                    # stats (ported verbatim), ai-review, notifications, voice, quick-capture
supabase/migrations # SQL schema + RLS + trigger + storage
supabase/functions  # weekly-review, parse-quick-capture (Deno edge functions)
scripts/gen-icons.mjs  # regenerates the neon icon set (sharp)
```

## Data backup

Settings is reachable by tapping your name (top-right of the dashboard).
The dashboard's Data panel exports/imports a JSON backup (web-compatible
`habit_tracker_v1` schema) as an escape hatch.
