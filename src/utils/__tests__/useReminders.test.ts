import { act, renderHook } from "@testing-library/react-native";
import { usePathname } from "expo-router";
import * as Notifications from "expo-notifications";

import { useInsightsStore } from "@/store/insightsStore";
import { useSettingsStore } from "@/store/settingsStore";
import { makeInsight } from "@/test-utils/factories";
import { syncReminders } from "../reminders";
import { useReminders } from "../useReminders";

jest.mock("../reminders", () => ({ syncReminders: jest.fn() }));

const wait = async () => await act(() => jest.advanceTimersByTime(1500));

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.mocked(usePathname).mockReturnValue("/");
});

afterEach(() => jest.useRealTimers());

describe("useReminders", () => {
  it("keeps reminders quiet while the app is open", async () => {
    await renderHook(() => useReminders());
    expect(Notifications.setNotificationHandler).toHaveBeenCalledWith(null);
  });

  it("syncs on start, and once for a burst of changes", async () => {
    await renderHook(() => useReminders());
    await wait();
    expect(syncReminders).toHaveBeenCalledTimes(1);

    await act(() => {
      useInsightsStore.setState({ insights: [makeInsight()] });
      useSettingsStore.setState({ reminderTime: "07:00" });
    });
    await wait();
    expect(syncReminders).toHaveBeenCalledTimes(2);

    await act(() => {
      useSettingsStore.setState({ typedKind: "idea" });
    });
    await wait();
    expect(syncReminders).toHaveBeenCalledTimes(2);
  });
});
