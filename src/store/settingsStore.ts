import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { InsightKind } from "@/types/insight";

type Settings = {
  captureMode: "scan" | "type";
  typedKind: InsightKind;
  reminderEnabled: boolean;
  /** HH:mm, local time. */
  reminderTime: string;
  reminderAsked: boolean;
};

type SettingsState = Settings & {
  hasHydrated: boolean;
  updateSettings: (updates: Partial<Settings>) => void;
};

/** Preferences for this phone. Not part of backups. */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      captureMode: "scan",
      typedKind: "quote",
      reminderEnabled: false,
      reminderTime: "08:00",
      reminderAsked: false,
      hasHydrated: false,
      updateSettings: (updates) => set(updates),
    }),
    {
      name: "settings-store-v1",
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ hasHydrated, updateSettings, ...settings }) => settings,
      onRehydrateStorage: () => () => {
        useSettingsStore.setState({ hasHydrated: true });
      },
    },
  ),
);
