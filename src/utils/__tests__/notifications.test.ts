import * as Notifications from "expo-notifications";

import { makeInsight } from "@/test-utils/factories";
import {
  cancelInsightReminder,
  configureNotificationHandler,
  evaluateAndScheduleReminder,
  getNextReminderDate,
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

  it("rotates messages by calendar day", () => {
    const jan1 = pickReminderMessage(new Date("2026-01-01T12:00:00.000Z"));
    const jan2 = pickReminderMessage(new Date("2026-01-02T12:00:00.000Z"));
    const jan3 = pickReminderMessage(new Date("2026-01-03T12:00:00.000Z"));

    expect(new Set([jan1, jan2, jan3]).size).toBe(3);
  });

  it("returns the same message for the same day", () => {
    const morning = pickReminderMessage(new Date("2026-02-14T08:00:00.000Z"));
    const evening = pickReminderMessage(new Date("2026-02-14T20:00:00.000Z"));
    expect(morning).toBe(evening);
  });
});

describe("getNextReminderDate", () => {
  it(`schedules ${REMINDER_INACTIVE_DAYS} days after the most recent insight`, () => {
    // Most recent insight: Feb 10 at 3pm
    const insights = [makeInsight({ createdAt: "2026-02-10T15:00:00.000Z" })];
    // Now: Feb 12 at noon (insight is still within 7 days)
    const now = new Date("2026-02-12T12:00:00.000Z").getTime();

    const result = getNextReminderDate(insights, now);

    // Should be Feb 17 at 20:00 (7 days after Feb 10)
    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(1); // February (0-indexed)
    expect(result.getDate()).toBe(17);
    expect(result.getHours()).toBe(20);
    expect(result.getMinutes()).toBe(0);
  });

  it("schedules same day when insight created after reminder time", () => {
    // Insight at 23:00 local — after the 20:00 reminder time
    // Uses local date construction to avoid timezone-dependent day shifts
    const date = new Date(2026, 1, 10, 23, 0, 0); // Feb 10, 23:00 local time
    const insights = [
      makeInsight({
        createdAt: date.toISOString(),
      }),
    ];
    const now = new Date(2026, 1, 12, 12, 0, 0).getTime(); // Feb 12, 12:00 local time

    const result = getNextReminderDate(insights, now);

    // 7 days after Feb 10 = Feb 17, snapped to 20:00
    expect(result.getFullYear()).toBe(2026);
    expect(result.getMonth()).toBe(1);
    expect(result.getDate()).toBe(17);
    expect(result.getHours()).toBe(20);
    expect(result.getMinutes()).toBe(0);
  });

  it("picks the most recent insight when multiple exist", () => {
    const insights = [
      makeInsight({ createdAt: "2026-02-01T10:00:00.000Z" }),
      makeInsight({ createdAt: "2026-02-10T15:00:00.000Z" }),
      makeInsight({ createdAt: "2026-02-05T08:00:00.000Z" }),
    ];
    const now = new Date("2026-02-12T12:00:00.000Z").getTime();

    const result = getNextReminderDate(insights, now);

    // 7 days after Feb 10 = Feb 17 at 20:00
    expect(result.getDate()).toBe(17);
    expect(result.getHours()).toBe(20);
  });

  it("schedules for today at 20:00 when no insights exist", () => {
    const now = new Date("2026-02-15T10:00:00.000Z").getTime();

    const result = getNextReminderDate([], now);

    expect(result.getDate()).toBe(15);
    expect(result.getHours()).toBe(20);
  });

  it("moves to tomorrow when target time is in the past", () => {
    // Insight from Feb 1 → target would be Feb 8 at 20:00, but now is Feb 15
    const insights = [makeInsight({ createdAt: "2026-02-01T10:00:00.000Z" })];
    const now = new Date("2026-02-15T21:00:00.000Z").getTime();

    const result = getNextReminderDate(insights, now);

    // Feb 8 at 20:00 is in the past, so should move forward to Feb 16 at 20:00
    expect(result.getDate()).toBe(16);
    expect(result.getHours()).toBe(20);
  });

  it("moves to tomorrow when no insights and current time is past 20:00", () => {
    const now = new Date("2026-02-15T21:30:00.000Z").getTime();

    const result = getNextReminderDate([], now);

    expect(result.getDate()).toBe(16);
    expect(result.getHours()).toBe(20);
  });

  it("ignores insights with invalid createdAt", () => {
    const insights = [
      makeInsight({ createdAt: "invalid-date" }),
      makeInsight({ createdAt: "2026-02-10T15:00:00.000Z" }),
    ];
    const now = new Date("2026-02-12T12:00:00.000Z").getTime();

    const result = getNextReminderDate(insights, now);

    // Should use the valid insight (Feb 10) → Feb 17 at 20:00
    expect(result.getDate()).toBe(17);
    expect(result.getHours()).toBe(20);
  });
});

describe("configureNotificationHandler", () => {
  it("sets the notification handler", () => {
    configureNotificationHandler();

    expect(Notifications.setNotificationHandler).toHaveBeenCalledWith(
      expect.objectContaining({
        handleNotification: expect.any(Function),
      }),
    );
  });

  it("handler returns correct configuration", async () => {
    configureNotificationHandler();

    const handler = (Notifications.setNotificationHandler as jest.Mock).mock
      .calls[0][0];
    const config = await handler.handleNotification();

    expect(config).toEqual({
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    });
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
  it("schedules reminder when permission is granted", async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({
      status: "granted",
    });

    await evaluateAndScheduleReminder([]);

    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
  });

  it("does nothing when permission is not granted", async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({
      status: "denied",
    });

    await evaluateAndScheduleReminder([]);

    expect(Notifications.scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it("cancels existing reminder before scheduling", async () => {
    (Notifications.getPermissionsAsync as jest.Mock).mockResolvedValueOnce({
      status: "granted",
    });

    const callOrder: string[] = [];
    (
      Notifications.cancelScheduledNotificationAsync as jest.Mock
    ).mockImplementation(() => {
      callOrder.push("cancel");
      return Promise.resolve();
    });
    (Notifications.scheduleNotificationAsync as jest.Mock).mockImplementation(
      () => {
        callOrder.push("schedule");
        return Promise.resolve("mock-id");
      },
    );

    await evaluateAndScheduleReminder([]);

    expect(callOrder).toEqual(["cancel", "schedule"]);
  });
});

describe("scheduleInsightReminder", () => {
  it("cancels existing reminder before scheduling a new one", async () => {
    await scheduleInsightReminder([]);

    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(
      "insight-reminder",
    );
    expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        identifier: "insight-reminder",
        content: expect.objectContaining({
          title: "Time for a new insight 📚",
        }),
        trigger: expect.objectContaining({
          type: "date",
        }),
      }),
    );
  });
});

describe("cancelInsightReminder", () => {
  it("cancels the scheduled notification by id", async () => {
    await cancelInsightReminder();

    expect(Notifications.cancelScheduledNotificationAsync).toHaveBeenCalledWith(
      "insight-reminder",
    );
  });
});
