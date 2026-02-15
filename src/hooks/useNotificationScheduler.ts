import { useEffect, useRef } from "react";
import { AppState, type AppStateStatus } from "react-native";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";

import { useInsightsStore } from "@/store/insightsStore";
import { useBooksStore } from "@/store/booksStore";
import {
  configureNotificationHandler,
  evaluateAndScheduleReminder,
  hasRecentInsight,
  REMINDER_NOTIFICATION_ID,
  requestNotificationPermission,
  setupAndroidChannel,
} from "@/utils/notifications";

export const useNotificationScheduler = () => {
  const insightsHydrated = useInsightsStore((s) => s.hasHydrated);
  const booksHydrated = useBooksStore((s) => s.hasHydrated);
  const insights = useInsightsStore((s) => s.insights);

  const hasInitialized = useRef(false);

  useEffect(() => {
    configureNotificationHandler();
  }, []);

  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const id = response.notification.request.identifier;
        if (id === REMINDER_NOTIFICATION_ID) {
          router.push("/insights/new");
        }
      },
    );
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!insightsHydrated || !booksHydrated) return;
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    const initialize = async () => {
      await setupAndroidChannel();
      const granted = await requestNotificationPermission();
      if (!granted) return;

      const recentInsight = hasRecentInsight(insights);
      await evaluateAndScheduleReminder(recentInsight);
    };

    initialize();
  }, [insightsHydrated, booksHydrated, insights]);

  useEffect(() => {
    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState === "active" && hasInitialized.current) {
        const currentInsights = useInsightsStore.getState().insights;
        const recentInsight = hasRecentInsight(currentInsights);
        evaluateAndScheduleReminder(recentInsight);
      }
    };

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange,
    );
    return () => subscription.remove();
  }, []);
};
