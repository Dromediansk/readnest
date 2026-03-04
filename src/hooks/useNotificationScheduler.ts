import { useEffect, useRef } from "react";
import { AppState, type AppStateStatus } from "react-native";
import * as Notifications from "expo-notifications";
import { router } from "expo-router";

import { useInsightsStore } from "@/store/insightsStore";
import { useBooksStore } from "@/store/booksStore";
import {
  configureNotificationHandler,
  evaluateAndScheduleReminder,
  REMINDER_NOTIFICATION_ID,
  requestNotificationPermission,
} from "@/utils/notifications";

export const useNotificationScheduler = () => {
  const insightsHydrated = useInsightsStore((s) => s.hasHydrated);
  const booksHydrated = useBooksStore((s) => s.hasHydrated);
  const insights = useInsightsStore((s) => s.insights);

  const hasInitialized = useRef(false);
  const lastInsightCountRef = useRef<number | null>(null);

  useEffect(() => {
    configureNotificationHandler();
  }, []);

  useEffect(() => {
    const subscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const id = response.notification.request.identifier;
        if (id === REMINDER_NOTIFICATION_ID) {
          router.push("/insights/new");
        }
      });
    return () => subscription.remove();
  }, []);

  // Initial permission request + first schedule
  useEffect(() => {
    if (!insightsHydrated || !booksHydrated) return;
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    const initialize = async () => {
      try {
        const granted = await requestNotificationPermission();
        if (!granted) return;

        lastInsightCountRef.current = insights.length;
        await evaluateAndScheduleReminder(insights);
      } catch (error) {
        console.warn("Notification initialization failed:", error);
      }
    };

    void initialize().catch((error) => {
      console.error("Failed to initialize notification scheduler:", error);
    });
  }, [insightsHydrated, booksHydrated, insights]);

  // Re-schedule when insights change (covers addInsight, deleteInsight, etc.)
  useEffect(() => {
    if (!hasInitialized.current) return;
    if (lastInsightCountRef.current === insights.length) return;

    lastInsightCountRef.current = insights.length;
    void evaluateAndScheduleReminder(insights).catch((error) => {
      console.error("Failed to schedule reminder notification:", error);
    });
  }, [insights]);

  // Re-evaluate on foreground only if insight count changed while backgrounded
  useEffect(() => {
    const handleAppStateChange = (nextState: AppStateStatus) => {
      if (nextState !== "active" || !hasInitialized.current) return;

      const currentInsights = useInsightsStore.getState().insights;
      if (lastInsightCountRef.current === currentInsights.length) return;

      lastInsightCountRef.current = currentInsights.length;
      void evaluateAndScheduleReminder(currentInsights).catch((error) => {
        console.error("Failed to schedule reminder notification:", error);
      });
    };

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange,
    );
    return () => subscription.remove();
  }, []);
};
