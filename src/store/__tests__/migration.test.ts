import AsyncStorage from "@react-native-async-storage/async-storage";

import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { useSettingsStore } from "@/store/settingsStore";
import {
  makeBook,
  makeInsight,
  resetFactoryCounter,
} from "@/test-utils/factories";

const storeRaw = (name: string, state: object, version = 0) =>
  AsyncStorage.setItem(name, JSON.stringify({ state, version }));

beforeEach(async () => {
  resetFactoryCounter();
  jest.useFakeTimers({ doNotFake: ["setImmediate", "nextTick"] });
  jest.setSystemTime(new Date(2026, 0, 15, 12));
  await AsyncStorage.clear();
  useBooksStore.setState({ books: [], hasHydrated: false });
  useInsightsStore.setState({ insights: [], hasHydrated: false });
});

afterEach(() => {
  jest.useRealTimers();
});

describe("updating from 1.0.0", () => {
  it("keeps every idea, including odd ones", async () => {
    await storeRaw("insights-store-v1", {
      insights: [
        makeInsight({ id: "a" }),
        { id: "b", bookId: "gone", content: "No tags or date" },
        makeInsight({ id: "c", createdAt: "not a date" }),
      ],
    });

    await useInsightsStore.persist.rehydrate();

    const { insights, hasHydrated } = useInsightsStore.getState();
    expect(insights.map((i) => i.id)).toEqual(["a", "b", "c"]);
    expect(insights.map((i) => i.review)).toEqual([
      { step: 0, dueAt: "2026-01-15" },
      { step: 0, dueAt: "2026-01-15" },
      { step: 0, dueAt: "2026-01-15" },
    ]);
    expect(insights[1].tags).toEqual([]);
    expect(insights.every((i) => !i.kind && !i.source)).toBe(true);
    expect(hasHydrated).toBe(true);
  });

  it("keeps every book unchanged", async () => {
    const books = [
      makeBook({ id: "bk-1", insightIds: ["a"] }),
      makeBook({ id: "bk-2", status: "finished", description: "Long" }),
    ];
    await storeRaw("books-store-v1", { books });

    await useBooksStore.persist.rehydrate();

    expect(useBooksStore.getState().books).toEqual(books);
    expect(useBooksStore.getState().hasHydrated).toBe(true);
  });

  it("doesn't move due dates once updated", async () => {
    const insight = makeInsight({ review: { step: 2, dueAt: "2026-03-01" } });
    await storeRaw("insights-store-v1", { insights: [insight] }, 1);

    await useInsightsStore.persist.rehydrate();

    expect(useInsightsStore.getState().insights).toEqual([insight]);
  });
});

describe("settings", () => {
  it("starts with scan, quotes and no reminder, and remembers changes", async () => {
    expect(useSettingsStore.getState()).toMatchObject({
      captureMode: "scan",
      typedKind: "quote",
      reminderEnabled: false,
      reminderTime: "08:00",
      reminderAsked: false,
    });

    useSettingsStore.getState().updateSettings({ captureMode: "type" });
    await useSettingsStore.persist.rehydrate();

    expect(useSettingsStore.getState().captureMode).toBe("type");
    expect(useSettingsStore.getState().hasHydrated).toBe(true);
  });
});
