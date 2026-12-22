import { act, renderHook } from "@testing-library/react-native";
import { usePathname } from "expo-router";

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
});
