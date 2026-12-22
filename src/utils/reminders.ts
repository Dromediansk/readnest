import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";

import { useInsightsStore } from "@/store/insightsStore";
import { useSettingsStore } from "@/store/settingsStore";
import { planReminders } from "@/utils/reminderPlan";

const CHANNEL_ID = "daily-review";

const createChannel = () =>
  Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: "Daily review",
    importance: AndroidImportance.DEFAULT,
  });

export const canNotify = async (): Promise<boolean> =>
  (await Notifications.getPermissionsAsync()).granted;

const rescheduleAll = async () => {
  const { insights, hasHydrated: areIdeasReady } = useInsightsStore.getState();
  const {
    reminderEnabled,
    reminderTime,
    hasHydrated: areSettingsReady,
  } = useSettingsStore.getState();
  if (!areIdeasReady || !areSettingsReady) return;

  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
  if (!reminderEnabled || !(await canNotify())) return;

  await createChannel();
  const reminders = planReminders({
    insights,
    now: new Date(),
    time: reminderTime,
  });
  for (const { date, count } of reminders) {
    await Notifications.scheduleNotificationAsync({
      content: {
        // Shows on the lock screen, so never any of the reader's text.
        title: count === 1 ? "1 idea is ready" : `${count} ideas are ready`,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: CHANNEL_ID,
      },
    });
  }
};

let lastSync: Promise<void> = Promise.resolve();

/** Replaces every scheduled reminder. Calls run one after another. */
export const syncReminders = (): Promise<void> => {
  lastSync = lastSync
    .then(rescheduleAll)
    .catch((error) => console.warn("Couldn't schedule reminders:", error));
  return lastSync;
};

/** Asks for permission if needed. Returns false when the reader refuses. */
export const enableReminders = async (): Promise<boolean> => {
  // Android 13 and later only ask once the app has a channel.
  await createChannel();
  const isAllowed =
    (await canNotify()) ||
    (await Notifications.requestPermissionsAsync()).granted;

  useSettingsStore
    .getState()
    .updateSettings({ reminderEnabled: isAllowed, reminderAsked: true });
  return isAllowed;
};
