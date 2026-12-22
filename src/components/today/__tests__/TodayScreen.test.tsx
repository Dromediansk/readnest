import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { router, useFocusEffect } from "expo-router";

import { TodayScreen } from "../../../../app/(tabs)/index";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { useSettingsStore } from "@/store/settingsStore";
import {
  makeBook,
  makeInsight,
  resetFactoryCounter,
} from "@/test-utils/factories";
import type { Book } from "@/types/book";
import type { Insight } from "@/types/insight";

const TODAY = "2026-01-15";

const dueIdea = (id: string, overrides: Partial<Insight> = {}) =>
  makeInsight({
    id,
    bookId: "b1",
    content: `Idea ${id}`,
    review: { step: 0, dueAt: TODAY },
    ...overrides,
  });

const dueIdeas = (count: number) =>
  Array.from({ length: count }, (_, index) =>
    dueIdea(`i${index + 1}`, {
      createdAt: new Date(2025, 0, index + 1).toISOString(),
    }),
  );

const readingBook = makeBook({
  id: "b1",
  title: "Atomic Habits",
  status: "reading",
});

const renderToday = async (
  insights: Insight[],
  books: Book[] = [readingBook],
) => {
  useBooksStore.setState({ books, hasHydrated: true });
  useInsightsStore.setState({ insights, hasHydrated: true });
  await render(<TodayScreen />);
};

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const queryButton = (name: string | RegExp) =>
  screen.queryByRole("button", { name });
const press = async (name: string | RegExp) =>
  await fireEvent.press(button(name));
/** Long enough that the next tap is meant for the new card. */
const pause = async () => await act(() => jest.advanceTimersByTime(1000));
const stored = (id: string) =>
  useInsightsStore.getState().insights.find((insight) => insight.id === id)!;

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 0, 15, 9));
  jest.clearAllMocks();
  resetFactoryCounter();
});

afterEach(() => jest.useRealTimers());

describe("reviewing", () => {
  it("shows the idea, where it is from, and how far along the reader is", async () => {
    await renderToday([
      dueIdea("i1", {
        page: 27,
        createdAt: new Date(2025, 8, 15).toISOString(),
      }),
      dueIdea("i2"),
      dueIdea("i3"),
      dueIdea("i4"),
    ]);
    expect(screen.getByText("Idea i1")).toBeTruthy();
    expect(
      screen.getByText("Atomic Habits · p. 27 · 4 months ago"),
    ).toBeTruthy();
    expect(screen.getByText("1 of 4")).toBeTruthy();
  });

  it("moves to the next card on Keep", async () => {
    await renderToday(dueIdeas(2));
    await press("Keep");
    expect(screen.queryByText("Idea i1")).toBeNull();
    expect(screen.getByText("Idea i2")).toBeTruthy();
    expect(screen.getByText("2 of 2")).toBeTruthy();
    expect(stored("i1").review).toMatchObject({
      step: 1,
      dueAt: "2026-01-17",
      lastOutcome: "keep",
    });
  });

  it("reviews one card on a double tap", async () => {
    await renderToday(dueIdeas(3));
    await press("Keep");
    await press("Keep");
    expect(stored("i2").review).toEqual({ step: 0, dueAt: TODAY });
    await pause();
    await press("Keep");
    expect(stored("i2").review).toMatchObject({ step: 1 });
  });

  it("stores own words on Sharpen and leaves the original alone", async () => {
    await renderToday([dueIdea("i1", { note: "Old words" })]);
    await press("Sharpen");
    const field = screen.getByLabelText("In your own words");
    expect(field.props.value).toBe("Old words");
    await fireEvent.changeText(field, "   ");
    expect(button("Save").props.accessibilityState.disabled).toBe(true);
    await fireEvent.changeText(field, "Systems beat goals");
    await press("Save");
    expect(stored("i1")).toMatchObject({
      content: "Idea i1",
      note: "Systems beat goals",
      review: { step: 1, lastOutcome: "sharpen" },
    });
  });

  it("changes nothing when writing is cancelled", async () => {
    await renderToday(dueIdeas(1));
    const before = stored("i1");
    await press("Sharpen");
    await fireEvent.changeText(
      screen.getByLabelText("In your own words"),
      "Draft",
    );
    await press("Cancel");
    expect(stored("i1")).toBe(before);
    expect(button("Keep")).toBeTruthy();
  });

  it("stores an experiment on Apply", async () => {
    await renderToday(dueIdeas(1));
    await press("Apply");
    expect(button("Save").props.accessibilityState.disabled).toBe(true);
    await fireEvent.changeText(
      screen.getByLabelText("What will you try?"),
      "Two-minute rule",
    );
    await press("Save");
    expect(stored("i1")).toMatchObject({
      content: "Idea i1",
      experiment: { note: "Two-minute rule", reflectAt: "2026-01-22" },
      review: { step: 1, lastOutcome: "apply" },
    });
  });

  it("keeps an idea in the library on Let go", async () => {
    await renderToday(dueIdeas(2));
    await press("Let go");
    expect(screen.getByText("Idea i2")).toBeTruthy();
    expect(stored("i1").review?.dueAt).toBeNull();
  });

  it("keeps the card and the words being written when the day changes", async () => {
    await renderToday([
      dueIdea("old"),
      dueIdea("new", {
        source: "typed",
        review: { step: 0, dueAt: "2026-01-16" },
      }),
    ]);
    await press("Sharpen");
    await fireEvent.changeText(
      screen.getByLabelText("In your own words"),
      "Draft",
    );
    await act(() => jest.advanceTimersByTime(16 * 60 * 60 * 1000));
    expect(screen.getByText("Idea old")).toBeTruthy();
    expect(screen.getByLabelText("In your own words").props.value).toBe(
      "Draft",
    );
  });
});

describe("undo", () => {
  it("brings back the card exactly as it was", async () => {
    await renderToday(dueIdeas(2));
    const before = stored("i1");
    await press("Let go");
    await press("Undo");
    expect(stored("i1")).toEqual(before);
    expect(screen.getByText("Idea i1")).toBeTruthy();
    expect(queryButton("Undo")).toBeNull();
  });

  it("covers only the last action", async () => {
    await renderToday(dueIdeas(2));
    await press("Keep");
    await pause();
    await press("Let go");
    await press("Undo");
    expect(stored("i1").review).toMatchObject({ step: 1 });
    expect(stored("i2").review).toEqual({ step: 0, dueAt: TODAY });
    expect(queryButton("Undo")).toBeNull();
  });

  it("still works after the last card", async () => {
    await renderToday(dueIdeas(1));
    await press("Keep");
    expect(screen.getByText("All done for today")).toBeTruthy();
    await press("Undo");
    expect(screen.getByText("Idea i1")).toBeTruthy();
  });

  it("is gone after leaving the screen", async () => {
    await renderToday(dueIdeas(2));
    await press("Keep");
    const [onFocus] = jest.mocked(useFocusEffect).mock.calls[0];
    await act(() => (onFocus() as () => void)());
    expect(queryButton("Undo")).toBeNull();
  });
});

describe("did it work?", () => {
  const tried = dueIdea("tried", {
    review: { step: 2, dueAt: "2026-02-01" },
    experiment: {
      note: "Two-minute rule",
      startedAt: "2026-01-08T08:00:00.000Z",
      reflectAt: TODAY,
    },
  });

  it("comes first and doesn't count towards the day's cards", async () => {
    await renderToday([...dueIdeas(1), tried]);
    expect(screen.getByText("Did it work?")).toBeTruthy();
    expect(screen.getByText("Two-minute rule")).toBeTruthy();
    expect(screen.getByText("Idea tried")).toBeTruthy();
    expect(screen.queryByText(/ of /)).toBeNull();
    await press("Not yet");
    expect(stored("tried").experiment).toMatchObject({
      reflectAt: "2026-01-22",
    });
    expect(screen.getByText("1 of 1")).toBeTruthy();
  });

  it("closes with the reader's reflection", async () => {
    await renderToday([tried]);
    await fireEvent.changeText(
      screen.getByLabelText("What happened? (optional)"),
      "Ran three times",
    );
    await press("It worked");
    expect(stored("tried").experiment).toMatchObject({
      result: "worked",
      reflection: "Ran three times",
    });
    await press("Undo");
    expect(stored("tried")).toEqual(tried);
  });
});

describe("reminder question", () => {
  const question = "Want a reminder when ideas are ready?";
  const finishReview = async (reminderAsked: boolean) => {
    useSettingsStore.setState({
      hasHydrated: true,
      reminderAsked,
      reminderEnabled: false,
    });
    await renderToday(dueIdeas(1));
    expect(screen.queryByText(question)).toBeNull();
    await press("Keep");
  };

  it("comes after the first review and turns reminders on", async () => {
    await finishReview(false);
    expect(screen.getByText(question)).toBeTruthy();
    await press("Remind me");
    await act(async () => {});
    expect(useSettingsStore.getState().reminderEnabled).toBe(true);
    expect(screen.queryByText(question)).toBeNull();
  });

  it("isn't repeated after a no", async () => {
    await finishReview(false);
    await press("No, thanks");
    expect(screen.queryByText(question)).toBeNull();
    expect(useSettingsStore.getState()).toMatchObject({
      reminderAsked: true,
      reminderEnabled: false,
    });
  });

  it("isn't asked again later", async () => {
    await finishReview(true);
    expect(screen.getByText("All done for today")).toBeTruthy();
    expect(screen.queryByText(question)).toBeNull();
  });
});

describe("states", () => {
  it("never looks empty while the library is loading", async () => {
    await renderToday([]);
    await act(() => {
      useInsightsStore.setState({ hasHydrated: false });
    });
    expect(screen.getByText("Loading your ideas…")).toBeTruthy();
    expect(queryButton("Save your first idea")).toBeNull();
  });

  it("offers to save a first idea", async () => {
    await renderToday([], []);
    await press("Save your first idea");
    expect(router.push).toHaveBeenCalledWith("/capture");
  });

  it("says when the first idea comes back", async () => {
    await renderToday([
      dueIdea("i1", { review: { step: 0, dueAt: "2026-01-16" } }),
    ]);
    expect(screen.getByText("Nothing due yet")).toBeTruthy();
    expect(
      screen.getByText("Your next ideas come back tomorrow."),
    ).toBeTruthy();
    expect(button("View details for Atomic Habits")).toBeTruthy();
    await press("Add an idea");
    expect(router.push).toHaveBeenCalledWith("/capture");
  });

  it("names the day when all is done", async () => {
    await renderToday(dueIdeas(1));
    await press("Keep");
    expect(screen.getByText("All done for today")).toBeTruthy();
    expect(
      screen.getByText("Your next ideas come back on Saturday."),
    ).toBeTruthy();
    expect(button("View details for Atomic Habits")).toBeTruthy();
  });

  it("promises no date when nothing is scheduled", async () => {
    await renderToday([dueIdea("i1", { review: { step: 1, dueAt: null } })]);
    expect(screen.getByText("Nothing due yet")).toBeTruthy();
    expect(screen.queryByText(/come back/)).toBeNull();
  });

  it("offers 5 more without saying how many are left", async () => {
    await renderToday(dueIdeas(13));
    for (let i = 0; i < 5; i++) {
      await press("Keep");
      await pause();
    }
    expect(screen.getByText("All done for today")).toBeTruthy();
    // The rest are overdue, so they are there tomorrow.
    expect(
      screen.getByText("Your next ideas come back tomorrow."),
    ).toBeTruthy();
    expect(screen.queryByText(/8|13/)).toBeNull();

    await press("Review 5 more");
    for (let i = 0; i < 5; i++) {
      await press("Keep");
      await pause();
    }
    expect(screen.getByText("All done for today")).toBeTruthy();

    await press("Review 5 more");
    for (let i = 0; i < 3; i++) {
      await press("Keep");
      await pause();
    }
    expect(queryButton("Review 5 more")).toBeNull();
  });
});
