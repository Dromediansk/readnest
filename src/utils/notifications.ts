import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import type { Insight } from "@/types/insight";
import { isWithinLastNDays } from "@/utils/helpers";

export const REMINDER_NOTIFICATION_ID = "daily-insight-reminder";

export const REMINDER_HOUR = 20;
export const REMINDER_MINUTE = 0;

export const REMINDER_MESSAGES = [
  "Your future self will thank you.",
  "Capture one idea before you forget.",
  "Write down what you learned.",
];

export const pickReminderMessage = (now: Date = new Date()): string => {
  const start = new Date(now.getFullYear(), 0, 0);
  const diff = now.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  const dayOfYear = Math.floor(diff / oneDay);
  return REMINDER_MESSAGES[dayOfYear % REMINDER_MESSAGES.length];
};

export const configureNotificationHandler = () => {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
};

export const requestNotificationPermission = async (): Promise<boolean> => {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
};

export const getNotificationPermissionStatus = async (): Promise<boolean> => {
  const { status } = await Notifications.getPermissionsAsync();
  return status === "granted";
};

export const setupAndroidChannel = async () => {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("reminders", {
      name: "Reading Reminders",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
};

export const cancelInsightReminder = async () => {
  await Notifications.cancelScheduledNotificationAsync(
    REMINDER_NOTIFICATION_ID,
  );
};

export const scheduleInsightReminder = async () => {
  await cancelInsightReminder();

  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_NOTIFICATION_ID,
    content: {
      title: "Time for your daily insight 📚",
      body: pickReminderMessage(),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: REMINDER_HOUR,
      minute: REMINDER_MINUTE,
      ...(Platform.OS === "android" && { channelId: "reminders" }),
    },
  });
};

export const REMINDER_INACTIVE_DAYS = 7;

export const hasRecentInsight = (
  insights: Insight[],
  nowMs: number = Date.now(),
): boolean => {
  return insights.some((insight) =>
    isWithinLastNDays(insight.createdAt, REMINDER_INACTIVE_DAYS, nowMs),
  );
};

export const evaluateAndScheduleReminder = async (
  hasRecentInsight: boolean,
) => {
  const hasPermission = await getNotificationPermissionStatus();
  if (!hasPermission) return;

  if (hasRecentInsight) {
    await cancelInsightReminder();
  } else {
    await scheduleInsightReminder();
  }
};
