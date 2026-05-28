import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import type { ReminderTone } from "./database.types";
import type { Profile } from "./profile";
import {
  computeStreak,
  missedYesterday,
  todayKey,
  type Habit,
  type Logs,
} from "./stats";

const isNative = Platform.OS !== "web";

/** Foreground handler — show the banner even when the app is open. */
export function configureNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!isNative) return false;
  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

export interface ReminderCopy {
  title: string;
  body: string;
}

/**
 * Smart copy: leads with the streak if one is hot, switches to "don't miss
 * twice" framing after a miss, otherwise a plain count — flavored by tone.
 */
export function generateReminderCopy(
  habits: Habit[],
  logs: Logs,
  tone: ReminderTone,
): ReminderCopy {
  const today = todayKey();
  const incomplete = habits.filter(
    (h) => !logs[today]?.habits?.[h.id]?.completed,
  );
  const n = incomplete.length;
  const plural = n === 1 ? "" : "s";

  const bestStreak = habits.reduce(
    (max, h) => Math.max(max, computeStreak(h.id, logs)),
    0,
  );
  const missedAny = habits.some(
    (h) =>
      missedYesterday(h.id, logs) &&
      !logs[today]?.habits?.[h.id]?.completed &&
      !logs[today]?.habits?.[h.id]?.forgiven,
  );

  // Everything already done today.
  if (n === 0) {
    const done: Record<ReminderTone, ReminderCopy> = {
      gentle: { title: "All done today", body: "Every habit checked in. Rest well." },
      direct: { title: "Day complete", body: "All habits logged. That's the work." },
      cheeky: { title: "Look at you", body: "Everything done already? Show-off." },
    };
    return done[tone];
  }

  if (missedAny) {
    const missed: Record<ReminderTone, ReminderCopy> = {
      gentle: {
        title: "A fresh start tonight",
        body: `Yesterday slipped — that's okay. ${n} habit${plural} waiting. One day at a time.`,
      },
      direct: {
        title: "Don't miss twice",
        body: `You missed yesterday. ${n} habit${plural} left today. Two in a row is how streaks die.`,
      },
      cheeky: {
        title: "Don't make it a habit (the bad kind)",
        body: `Missed yesterday. ${n} waiting. Miss twice and we're not friends anymore.`,
      },
    };
    return missed[tone];
  }

  if (bestStreak >= 7) {
    const streak: Record<ReminderTone, ReminderCopy> = {
      gentle: {
        title: `${bestStreak} days strong`,
        body: `You're on a ${bestStreak}-day streak. ${n} habit${plural} to keep it alive.`,
      },
      direct: {
        title: `${bestStreak}-day streak on the line`,
        body: `Protect it. ${n} habit${plural} waiting tonight.`,
      },
      cheeky: {
        title: `${bestStreak} days — don't blow it now`,
        body: `${n} habit${plural} between you and bragging rights.`,
      },
    };
    return streak[tone];
  }

  const base: Record<ReminderTone, ReminderCopy> = {
    gentle: {
      title: "Time to check in",
      body: `Whenever you're ready — ${n} habit${plural} waiting.`,
    },
    direct: {
      title: "Time to check in",
      body: `${n} habit${plural} waiting.`,
    },
    cheeky: {
      title: "Yoo-hoo",
      body: `${n} habit${plural} waiting. They won't check themselves.`,
    },
  };
  return base[tone];
}

const ANDROID_CHANNEL_ID = "reminders";

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: "Daily reminders",
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

export async function cancelReminders(): Promise<void> {
  if (!isNative) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}

/**
 * Cancels existing reminders and, if enabled + permitted, schedules one
 * repeating daily local notification at the profile's reminder_time with
 * copy reflecting the current streak / missed state.
 */
export async function syncReminders(
  profile: Profile,
  habits: Habit[],
  logs: Logs,
): Promise<void> {
  if (!isNative) return;
  await cancelReminders();
  if (!profile.reminder_enabled) return;

  const granted = await requestNotificationPermission();
  if (!granted) return;

  await ensureAndroidChannel();

  const [hourStr, minuteStr] = profile.reminder_time.split(":");
  const hour = Number.parseInt(hourStr, 10);
  const minute = Number.parseInt(minuteStr, 10);
  const copy = generateReminderCopy(habits, logs, profile.reminder_tone);

  await Notifications.scheduleNotificationAsync({
    content: {
      title: copy.title,
      body: copy.body,
      data: { url: "/" },
      ...(Platform.OS === "android" ? { channelId: ANDROID_CHANNEL_ID } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });
}
