import { create } from "zustand";

import type { ReminderTone } from "./database.types";

interface OnboardingDraft {
  displayName: string;
  avatarUrl: string | null;
  identityStatement: string;
  reminderTime: string; // 'HH:MM'
  reminderTone: ReminderTone;
  reminderEnabled: boolean;
  setDraft: (patch: Partial<Omit<OnboardingDraft, "setDraft" | "reset">>) => void;
  reset: () => void;
}

const DEFAULTS = {
  displayName: "",
  avatarUrl: null as string | null,
  identityStatement:
    "Someone who shows up daily for the work that matters.",
  reminderTime: "20:00",
  reminderTone: "direct" as ReminderTone,
  reminderEnabled: true,
};

export const useOnboardingDraft = create<OnboardingDraft>((set) => ({
  ...DEFAULTS,
  setDraft: (patch) => set(patch),
  reset: () => set(DEFAULTS),
}));
