import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { router, usePathname } from "expo-router";
import * as Notifications from "expo-notifications";

import { useInsightsStore } from "@/store/insightsStore";
import { useSettingsStore } from "@/store/settingsStore";
import { syncReminders } from "@/utils/reminders";

const SYNC_DELAY_MS = 1000;

/** Keeps reminders up to date, and opens Today when one is tapped. */
export const useReminders = () => {
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const syncNow = () => {
      clearTimeout(timer);
      timer = undefined;
      void syncReminders();
    };
    const syncSoon = () => {
      clearTimeout(timer);
      timer = setTimeout(syncNow, SYNC_DELAY_MS);
    };

    syncSoon();
    const unsubscribeIdeas = useInsightsStore.subscribe((state, previous) => {
      if (
        state.insights !== previous.insights ||
        state.hasHydrated !== previous.hasHydrated
      ) {
        syncSoon();
      }
    });
    const unsubscribeSettings = useSettingsStore.subscribe(
      (state, previous) => {
        if (
          state.reminderEnabled !== previous.reminderEnabled ||
          state.reminderTime !== previous.reminderTime ||
          state.hasHydrated !== previous.hasHydrated
        ) {
          syncSoon();
        }
      },
    );
    // On the way out, a waiting sync runs now, because timers may not run in
    // the background.
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active" || timer !== undefined) syncNow();
    });

    return () => {
      clearTimeout(timer);
      unsubscribeIdeas();
      unsubscribeSettings();
      appState.remove();
    };
  }, []);

  // Without this, reminders also pop up over the open app.
  useEffect(() => Notifications.setNotificationHandler(null), []);

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(
      () => {
        // Leaving a form would lose what the reader was writing.
        const isInForm = /^\/(capture|add-book-manual)$|\/edit$/.test(
          pathnameRef.current,
        );
        if (isInForm) return;

        // dismissTo closes screens above the tabs, but can't switch tabs.
        if (router.canDismiss()) router.dismissTo("/(tabs)");
        else router.navigate("/(tabs)");
      },
    );
    return () => subscription.remove();
  }, []);
};
