import { act, renderHook } from "@testing-library/react-native";
import { AppState, type AppStateStatus } from "react-native";

import { useToday } from "../useToday";

const setClock = (day: number, hour: number, minute = 0) =>
  jest.setSystemTime(new Date(2026, 0, day, hour, minute));

let changeAppState: (state: AppStateStatus) => void;

beforeEach(() => {
  jest.useFakeTimers();
  jest.spyOn(AppState, "addEventListener").mockImplementation((_, listener) => {
    changeAppState = listener;
    return { remove: jest.fn() };
  });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("useToday", () => {
  it("changes at every midnight while the app stays open", async () => {
    setClock(15, 23, 58);
    const { result } = await renderHook(() => useToday());
    expect(result.current).toBe("2026-01-15");

    await act(() => jest.advanceTimersByTime(3 * 60 * 1000));
    expect(result.current).toBe("2026-01-16");

    await act(() => jest.advanceTimersByTime(24 * 60 * 60 * 1000));
    expect(result.current).toBe("2026-01-17");
  });

  it("catches up when the app returns to the foreground", async () => {
    setClock(15, 22);
    const { result } = await renderHook(() => useToday());

    // Timers don't run while the phone sleeps, so only the clock moves here.
    setClock(17, 8);
    await act(() => changeAppState("active"));
    expect(result.current).toBe("2026-01-17");
  });
});
