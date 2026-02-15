import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import type { Insight } from "@/types/insight";
import { toTime } from "@/utils/helpers";

export const REMINDER_NOTIFICATION_ID = "daily-insight-reminder";

export const REMINDER_HOUR = 20;
export const REMINDER_MINUTE = 0;
export const REMINDER_INACTIVE_DAYS = 7;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const REMINDER_MESSAGES = [
  "Your future self will thank you.",
  "Capture one idea before you forget.",
  "Write down what you're learning from your reading.",
];

export const pickReminderMessage = (now: Date = new Date()): string => {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  const dayOfYear = Math.floor(
    (Date.UTC(y, m, d) - Date.UTC(y, 0, 1)) / MS_PER_DAY,
  );
  return REMINDER_MESSAGES[dayOfYear % REMINDER_MESSAGES.length];
};

export const getNextReminderDate = (
  insights: Insight[],
  nowMs: number = Date.now(),
): Date => {
  const now = new Date(nowMs);

  // Find the most recent insight by parsed epoch time
  let latestMs = 0;
  for (const insight of insights) {
    const ms = toTime(insight.createdAt);
    if (ms > latestMs) latestMs = ms;
  }

  let targetDate: Date;

  if (latestMs > 0) {
    // Schedule for REMINDER_INACTIVE_DAYS after the most recent insight
    targetDate = new Date(latestMs);
    targetDate.setDate(targetDate.getDate() + REMINDER_INACTIVE_DAYS);
  } else {
    // No valid insights — schedule for today
    targetDate = new Date(now);
  }

  // Set to REMINDER_HOUR:REMINDER_MINUTE
  targetDate.setHours(REMINDER_HOUR, REMINDER_MINUTE, 0, 0);

  // If the target is in the past, snap to the next upcoming reminder time
  if (targetDate.getTime() <= nowMs) {
    targetDate = new Date(now);
    targetDate.setHours(REMINDER_HOUR, REMINDER_MINUTE, 0, 0);

    // If today's reminder time has also passed, move to tomorrow
    if (targetDate.getTime() <= nowMs) {
      targetDate.setDate(targetDate.getDate() + 1);
    }
  }

  return targetDate;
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

export const scheduleInsightReminder = async (insights: Insight[]) => {
  await cancelInsightReminder();
  await setupAndroidChannel();

  const triggerDate = getNextReminderDate(insights);

  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_NOTIFICATION_ID,
    content: {
      title: "Time for your daily insight 📚",
      body: pickReminderMessage(triggerDate),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
      ...(Platform.OS === "android" && { channelId: "reminders" }),
    },
  });
};

export const evaluateAndScheduleReminder = async (insights: Insight[]) => {
  try {
    const hasPermission = await getNotificationPermissionStatus();
    if (!hasPermission) return;

    await scheduleInsightReminder(insights);
  } catch (error) {
    console.warn("Failed to schedule insight reminder:", error);
  }
};
