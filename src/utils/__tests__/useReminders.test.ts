import { act, renderHook } from "@testing-library/react-native";
import { router, usePathname } from "expo-router";
import * as Notifications from "expo-notifications";

import { useInsightsStore } from "@/store/insightsStore";
import { useSettingsStore } from "@/store/settingsStore";
import { makeInsight } from "@/test-utils/factories";
import { syncReminders } from "../reminders";
import { useReminders } from "../useReminders";

jest.mock("../reminders", () => ({ syncReminders: jest.fn() }));

const wait = () => act(() => jest.advanceTimersByTime(1500));

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.mocked(usePathname).mockReturnValue("/");
});

afterEach(() => jest.useRealTimers());

describe("useReminders", () => {
  it("syncs on start, and once for a burst of changes", () => {
    renderHook(() => useReminders());
    wait();
    expect(syncReminders).toHaveBeenCalledTimes(1);

    act(() => {
      useInsightsStore.setState({ insights: [makeInsight()] });
      useSettingsStore.setState({ reminderTime: "07:00" });
    });
    wait();
    expect(syncReminders).toHaveBeenCalledTimes(2);

    act(() => {
      useSettingsStore.setState({ typedKind: "idea" });
    });
    wait();
    expect(syncReminders).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["/shelf", 1],
    ["/capture", 0],
    ["/books/b1/insights/i1/edit", 0],
  ])("from %s, a tapped reminder opens Today %i times", (pathname, times) => {
    jest.mocked(usePathname).mockReturnValue(pathname);
    renderHook(() => useReminders());
    const [onTap] = jest.mocked(
      Notifications.addNotificationResponseReceivedListener,
    ).mock.calls[0];
    act(() => onTap({} as Notifications.NotificationResponse));
    expect(router.dismissTo).toHaveBeenCalledTimes(times);
  });
});
