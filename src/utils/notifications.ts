import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import dayjs from "dayjs";
import dayOfYear from "dayjs/plugin/dayOfYear";

import type { Insight } from "@/types/insight";
import { toTime } from "@/utils/helpers";

dayjs.extend(dayOfYear);

export const REMINDER_NOTIFICATION_ID = "daily-insight-reminder";

// When true, the reminder fires ~5 seconds from now (disabled during tests)
const DEBUG_NOTIFICATIONS = __DEV__ && typeof jest === "undefined" && false;
const DEBUG_DELAY_SECONDS = 5;

export const REMINDER_HOUR = 20;
export const REMINDER_MINUTE = 0;
export const REMINDER_INACTIVE_DAYS = 7;

export const REMINDER_MESSAGES = [
  "Your future self will thank you.",
  "Capture one idea before you forget.",
  "Write down what you're learning from your reading.",
  "One insight a day keeps forgetting at bay.",
  "What stood out in your reading today?",
  "A quick note now saves a lost thought later.",
  "Even a single sentence counts — jot it down.",
];

export const pickReminderMessage = (now: Date = new Date()): string => {
  const index = dayjs(now).dayOfYear() % REMINDER_MESSAGES.length;
  return REMINDER_MESSAGES[index];
};

export const getNextReminderDate = (
  insights: Insight[],
  nowMs: number = Date.now(),
): Date => {
  if (DEBUG_NOTIFICATIONS) {
    return dayjs(nowMs).add(DEBUG_DELAY_SECONDS, "second").toDate();
  }

  const now = dayjs(nowMs);

  // Find the most recent insight by parsed epoch time
  let latestMs = 0;
  for (const insight of insights) {
    const ms = toTime(insight.createdAt);
    if (ms > 0 && ms > latestMs) latestMs = ms;
  }

  let target =
    latestMs > 0 ? dayjs(latestMs).add(REMINDER_INACTIVE_DAYS, "day") : now;

  target = target.hour(REMINDER_HOUR).minute(REMINDER_MINUTE).second(0);

  // If the target is in the past, snap to the next upcoming reminder time
  if (!target.isAfter(now)) {
    target = now.hour(REMINDER_HOUR).minute(REMINDER_MINUTE).second(0);

    // If today's reminder time has also passed, move to tomorrow
    if (!target.isAfter(now)) {
      target = target.add(1, "day");
    }
  }

  return target.toDate();
};

export const configureNotificationHandler = () => {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });

  // Set up Android notification channel once during initialization
  if (Platform.OS === "android") {
    void Notifications.setNotificationChannelAsync("reminders", {
      name: "Reading Reminders",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
};

export const requestNotificationPermission = async (): Promise<boolean> => {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === "granted";
};

export const getNotificationPermissionStatus = async (): Promise<boolean> => {
  const { status } = await Notifications.getPermissionsAsync();
  return status === "granted";
};

export const cancelInsightReminder = async () => {
  await Notifications.cancelScheduledNotificationAsync(
    REMINDER_NOTIFICATION_ID,
  );
};

export const scheduleInsightReminder = async (insights: Insight[]) => {
  await cancelInsightReminder();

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
