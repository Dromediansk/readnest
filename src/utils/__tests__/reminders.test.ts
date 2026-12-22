import * as Notifications from "expo-notifications";

import { useInsightsStore } from "@/store/insightsStore";
import { useSettingsStore } from "@/store/settingsStore";
import { makeInsight } from "@/test-utils/factories";
import { enableReminders, syncReminders } from "../reminders";

const schedule = jest.mocked(Notifications.scheduleNotificationAsync);
const cancelAll = jest.mocked(
  Notifications.cancelAllScheduledNotificationsAsync,
);
const getPermission = jest.mocked(Notifications.getPermissionsAsync);
const requestPermission = jest.mocked(Notifications.requestPermissionsAsync);

const permission = (granted: boolean) =>
  ({ granted }) as Notifications.NotificationPermissionsStatus;

const seed = (count: number, reminderEnabled = true) => {
  useInsightsStore.setState({
    hasHydrated: true,
    insights: Array.from({ length: count }, () =>
      makeInsight({
        content: "Secret passage",
        review: { step: 1, dueAt: "2026-01-15" },
      }),
    ),
  });
  useSettingsStore.setState({
    hasHydrated: true,
    reminderEnabled,
    reminderAsked: false,
    reminderTime: "08:00",
  });
};

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 0, 15, 7) });
  jest.clearAllMocks();
  getPermission.mockResolvedValue(permission(true));
  requestPermission.mockResolvedValue(permission(true));
});

afterEach(() => jest.useRealTimers());

describe("syncReminders", () => {
  it.each([
    [1, "1 idea is ready"],
    [3, "3 ideas are ready"],
  ])("announces %i with a count only", async (count, title) => {
    seed(count);
    await syncReminders();
    expect(schedule).toHaveBeenCalledTimes(14);
    expect(schedule.mock.calls[0][0]).toMatchObject({
      content: { title },
      trigger: { date: new Date(2026, 0, 15, 8), channelId: "daily-review" },
    });
    expect(JSON.stringify(schedule.mock.calls)).not.toContain("Secret");
  });

  it("clears reminders already shown, so ignored ones don't pile up", async () => {
    seed(1);
    await syncReminders();
    expect(Notifications.dismissAllNotificationsAsync).toHaveBeenCalled();
  });

  it("waits until ideas and settings have loaded", async () => {
    seed(1);
    useSettingsStore.setState({ hasHydrated: false });
    await syncReminders();
    useSettingsStore.setState({ hasHydrated: true });
    useInsightsStore.setState({ hasHydrated: false });
    await syncReminders();
    expect(cancelAll).not.toHaveBeenCalled();
    expect(schedule).not.toHaveBeenCalled();
  });

  it("only cancels when reminders are off", async () => {
    seed(1, false);
    await syncReminders();
    expect(cancelAll).toHaveBeenCalledTimes(1);
    expect(schedule).not.toHaveBeenCalled();
  });

  it("schedules nothing without permission", async () => {
    seed(1);
    getPermission.mockResolvedValue(permission(false));
    await syncReminders();
    expect(schedule).not.toHaveBeenCalled();
  });

  it("leaves one set after two calls at once", async () => {
    seed(1);
    const pending: string[] = [];
    schedule.mockImplementation(async () => {
      await Promise.resolve();
      pending.push("reminder");
      return "id";
    });
    cancelAll.mockImplementation(async () => {
      await Promise.resolve();
      pending.length = 0;
    });
    await Promise.all([syncReminders(), syncReminders()]);
    expect(pending).toHaveLength(14);
  });

  it("recovers after a failure", async () => {
    seed(1);
    jest.spyOn(console, "warn").mockImplementation(() => {});
    cancelAll.mockRejectedValueOnce(new Error("no"));
    await syncReminders();
    await syncReminders();
    expect(schedule).toHaveBeenCalledTimes(14);
  });
});

describe("enableReminders", () => {
  it("turns reminders on once allowed", async () => {
    seed(1, false);
    getPermission.mockResolvedValue(permission(false));
    await expect(enableReminders()).resolves.toBe(true);
    // Android 13 only asks once the app has a channel.
    expect(
      jest.mocked(Notifications.setNotificationChannelAsync).mock
        .invocationCallOrder[0],
    ).toBeLessThan(requestPermission.mock.invocationCallOrder[0]);
    expect(useSettingsStore.getState()).toMatchObject({
      reminderEnabled: true,
      reminderAsked: true,
    });
  });

  it("stays off when refused", async () => {
    seed(1, false);
    getPermission.mockResolvedValue(permission(false));
    requestPermission.mockResolvedValue(permission(false));
    await expect(enableReminders()).resolves.toBe(false);
    expect(useSettingsStore.getState()).toMatchObject({
      reminderEnabled: false,
      reminderAsked: true,
    });
  });
});
