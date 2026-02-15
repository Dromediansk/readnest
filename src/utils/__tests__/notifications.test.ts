import * as Notifications from "expo-notifications";

import { makeInsight } from "@/test-utils/factories";
import {
  cancelInsightReminder,
  evaluateAndScheduleReminder,
  hasRecentInsight,
  pickReminderMessage,
  REMINDER_INACTIVE_DAYS,
  REMINDER_MESSAGES,
  requestNotificationPermission,
  scheduleInsightReminder,
} from "@/utils/notifications";

beforeEach(() => {
  jest.clearAllMocks();
});

describe("pickReminderMessage", () => {
  it("returns a message from the REMINDER_MESSAGES array", () => {
    const message = pickReminderMessage(new Date("2026-02-14T12:00:00.000Z"));
    expect(REMINDER_MESSAGES).toContain(message);
  });

  it("rotates messages based on day of year", () => {
    const jan1 = pickReminderMessage(new Date("2026-01-01T12:00:00.000Z"));
    const jan2 = pickReminderMessage(new Date("2026-01-02T12:00:00.000Z"));
    const jan3 = pickReminderMessage(new Date("2026-01-03T12:00:00.000Z"));

    // 3 consecutive days should produce 3 different messages (since array length is 3)
    expect(new Set([jan1, jan2, jan3]).size).toBe(3);
  });

  it("returns the same message for the same day", () => {
    const morning = pickReminderMessage(
      new Date("2026-02-14T08:00:00.000Z"),
    );
    const evening = pickReminderMessage(
      new Date("2026-02-14T20:00:00.000Z"),
    );
    expect(morning).toBe(evening);
  });
});

describe("hasRecentInsight", () => {
  // "now" is Feb 15 at noon
  const now = new Date("2026-02-15T12:00:00.000Z").getTime();

  it(`returns true when an insight was created within ${REMINDER_INACTIVE_DAYS} days`, () => {
    const insights = [
      makeInsight({ createdAt: "2026-02-14T10:00:00.000Z" }),
    ];
    expect(hasRecentInsight(insights, now)).toBe(true);
  });

  it(`returns false when all insights are older than ${REMINDER_INACTIVE_DAYS} days`, () => {
    const insights = [
      makeInsight({ createdAt: "2026-02-01T10:00:00.000Z" }),
    ];
    expect(hasRecentInsight(insights, now)).toBe(false);
  });

  it("returns false for an empty array", () => {
    expect(hasRecentInsight([], now)).toBe(false);
  });

  it("returns true when at least one insight is recent among old ones", () => {
    const insights = [
      makeInsight({ createdAt: "2026-01-01T10:00:00.000Z" }),
      makeInsight({ createdAt: "2026-02-12T11:00:00.000Z" }),
    ];
    expect(hasRecentInsight(insights, now)).toBe(true);
  });

  it("returns false for insight exactly at the 7-day boundary", () => {
    const insights = [
      makeInsight({ createdAt: "2026-02-08T12:00:00.000Z" }),
    ];
    expect(hasRecentInsight(insights, now)).toBe(false);
  });
});

describe("requestNotificationPermission", () => {
  it("returns true when permission is granted", async () => {
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValueOnce({
      status: "granted",
    });
    expect(await requestNotificationPermission()).toBe(true);
  });

  it("returns false when permission is denied", async () => {
    (Notifications.requestPermissionsAsync as jest.Mock).mockResolvedValueOnce({
      status: "denied",
    });
    expect(await requestNotificationPermission()).toBe(false);
  });
});

describe("evaluateAndScheduleReminder", () => {
  it("cancels reminder when user has a recent insight", async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({
      status: "granted",
    });

    await evaluateAndScheduleReminder(true);

    expect(
      Notifications.cancelScheduledNotificationAsync,
    ).toHaveBeenCalledWith("daily-insight-reminder");
    expect(
      Notifications.scheduleNotificationAsync,
    ).not.toHaveBeenCalled();
  });

  it("schedules reminder when user has no recent insight", async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({
      status: "granted",
    });

    await evaluateAndScheduleReminder(false);

    expect(
      Notifications.scheduleNotificationAsync,
    ).toHaveBeenCalledTimes(1);
  });

  it("does nothing when permission is not granted", async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({
      status: "denied",
    });

    await evaluateAndScheduleReminder(false);

    expect(
      Notifications.scheduleNotificationAsync,
    ).not.toHaveBeenCalled();
    expect(
      Notifications.cancelScheduledNotificationAsync,
    ).not.toHaveBeenCalled();
  });
});

describe("scheduleInsightReminder", () => {
  it("cancels existing reminder before scheduling a new one", async () => {
    await scheduleInsightReminder();

    expect(
      Notifications.cancelScheduledNotificationAsync,
    ).toHaveBeenCalledWith("daily-insight-reminder");
    expect(
      Notifications.scheduleNotificationAsync,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: "daily-insight-reminder",
        content: expect.objectContaining({
          title: "Time for your daily insight 📚",
        }),
      }),
    );
  });
});

describe("cancelInsightReminder", () => {
  it("cancels the scheduled notification by id", async () => {
    await cancelInsightReminder();

    expect(
      Notifications.cancelScheduledNotificationAsync,
    ).toHaveBeenCalledWith("daily-insight-reminder");
  });
});
