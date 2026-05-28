# Cadence — agent notes

The rhythm of becoming. Cockpit-aesthetic habit tracker.

- **Stack:** Expo SDK 54 (React Native 0.81, React 19.1, TypeScript strict),
  expo-router, NativeWind v4, Supabase, TanStack Query, Zustand. See
  [README.md](./README.md) for full setup.
- **Pinned to SDK 54.** Don't bump unless you've checked Expo Go support on
  the relevant devices — moving to 56 breaks Expo Go on older iOS.
- **Add native modules** with `npx expo install <pkg>` so version alignment
  goes through the Expo SDK bundle.
- The web reference lives at `reference /habit-tracker.jsx` (note the trailing
  space in the folder name). The whole app is a faithful port.
- The linchpin you must respect: `src/lib/storage.ts` maps normalized
  `daily_logs` / `mood_logs` rows into the web's denormalized `logs` shape so
  the stats functions (`src/lib/stats.ts`) port verbatim.
