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

const renderToday = (insights: Insight[], books: Book[] = [readingBook]) => {
  useBooksStore.setState({ books, hasHydrated: true });
  useInsightsStore.setState({ insights, hasHydrated: true });
  render(<TodayScreen />);
};

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const queryButton = (name: string | RegExp) =>
  screen.queryByRole("button", { name });
const press = (name: string | RegExp) => fireEvent.press(button(name));
/** Long enough that the next tap is meant for the new card. */
const pause = () => act(() => jest.advanceTimersByTime(1000));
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
  it("shows the idea, where it is from, and how far along the reader is", () => {
    renderToday([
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

  it("moves to the next card on Keep", () => {
    renderToday(dueIdeas(2));
    press("Keep");
    expect(screen.queryByText("Idea i1")).toBeNull();
    expect(screen.getByText("Idea i2")).toBeTruthy();
    expect(screen.getByText("2 of 2")).toBeTruthy();
    expect(stored("i1").review).toMatchObject({
      step: 1,
      dueAt: "2026-01-17",
      lastOutcome: "keep",
    });
  });

  it("reviews one card on a double tap", () => {
    renderToday(dueIdeas(3));
    press("Keep");
    press("Keep");
    expect(stored("i2").review).toEqual({ step: 0, dueAt: TODAY });
    pause();
    press("Keep");
    expect(stored("i2").review).toMatchObject({ step: 1 });
  });

  it("stores own words on Sharpen and leaves the original alone", () => {
    renderToday([dueIdea("i1", { note: "Old words" })]);
    press("Sharpen");
    const field = screen.getByLabelText("In your own words");
    expect(field.props.value).toBe("Old words");
    fireEvent.changeText(field, "   ");
    expect(button("Save").props.accessibilityState.disabled).toBe(true);
    fireEvent.changeText(field, "Systems beat goals");
    press("Save");
    expect(stored("i1")).toMatchObject({
      content: "Idea i1",
      note: "Systems beat goals",
      review: { step: 1, lastOutcome: "sharpen" },
    });
  });

  it("changes nothing when writing is cancelled", () => {
    renderToday(dueIdeas(1));
    const before = stored("i1");
    press("Sharpen");
    fireEvent.changeText(screen.getByLabelText("In your own words"), "Draft");
    press("Cancel");
    expect(stored("i1")).toBe(before);
    expect(button("Keep")).toBeTruthy();
  });

  it("stores an experiment on Apply", () => {
    renderToday(dueIdeas(1));
    press("Apply");
    expect(button("Save").props.accessibilityState.disabled).toBe(true);
    fireEvent.changeText(
      screen.getByLabelText("What will you try?"),
      "Two-minute rule",
    );
    press("Save");
    expect(stored("i1")).toMatchObject({
      content: "Idea i1",
      experiment: { note: "Two-minute rule", reflectAt: "2026-01-22" },
      review: { step: 1, lastOutcome: "apply" },
    });
  });

  it("keeps an idea in the library on Let go", () => {
    renderToday(dueIdeas(2));
    press("Let go");
    expect(screen.getByText("Idea i2")).toBeTruthy();
    expect(stored("i1").review?.dueAt).toBeNull();
  });

  it("keeps the card and the words being written when the day changes", () => {
    renderToday([
      dueIdea("old"),
      dueIdea("new", {
        source: "typed",
        review: { step: 0, dueAt: "2026-01-16" },
      }),
    ]);
    press("Sharpen");
    fireEvent.changeText(screen.getByLabelText("In your own words"), "Draft");
    act(() => jest.advanceTimersByTime(16 * 60 * 60 * 1000));
    expect(screen.getByText("Idea old")).toBeTruthy();
    expect(screen.getByLabelText("In your own words").props.value).toBe(
      "Draft",
    );
  });
});

describe("undo", () => {
  it("brings back the card exactly as it was", () => {
    renderToday(dueIdeas(2));
    const before = stored("i1");
    press("Let go");
    press("Undo");
    expect(stored("i1")).toEqual(before);
    expect(screen.getByText("Idea i1")).toBeTruthy();
    expect(queryButton("Undo")).toBeNull();
  });

  it("covers only the last action", () => {
    renderToday(dueIdeas(2));
    press("Keep");
    pause();
    press("Let go");
    press("Undo");
    expect(stored("i1").review).toMatchObject({ step: 1 });
    expect(stored("i2").review).toEqual({ step: 0, dueAt: TODAY });
    expect(queryButton("Undo")).toBeNull();
  });

  it("still works after the last card", () => {
    renderToday(dueIdeas(1));
    press("Keep");
    expect(screen.getByText("All done for today")).toBeTruthy();
    press("Undo");
    expect(screen.getByText("Idea i1")).toBeTruthy();
  });

  it("is gone after leaving the screen", () => {
    renderToday(dueIdeas(2));
    press("Keep");
    const [onFocus] = jest.mocked(useFocusEffect).mock.calls[0];
    act(() => (onFocus() as () => void)());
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

  it("comes first and doesn't count towards the day's cards", () => {
    renderToday([...dueIdeas(1), tried]);
    expect(screen.getByText("Did it work?")).toBeTruthy();
    expect(screen.getByText("Two-minute rule")).toBeTruthy();
    expect(screen.getByText("Idea tried")).toBeTruthy();
    expect(screen.queryByText(/ of /)).toBeNull();
    press("Not yet");
    expect(stored("tried").experiment).toMatchObject({
      reflectAt: "2026-01-22",
    });
    expect(screen.getByText("1 of 1")).toBeTruthy();
  });

  it("closes with the reader's reflection", () => {
    renderToday([tried]);
    fireEvent.changeText(
      screen.getByLabelText("What happened? (optional)"),
      "Ran three times",
    );
    press("It worked");
    expect(stored("tried").experiment).toMatchObject({
      result: "worked",
      reflection: "Ran three times",
    });
    press("Undo");
    expect(stored("tried")).toEqual(tried);
  });
});

describe("reminder question", () => {
  const question = "Want a reminder when ideas are ready?";
  const finishReview = (reminderAsked: boolean) => {
    useSettingsStore.setState({
      hasHydrated: true,
      reminderAsked,
      reminderEnabled: false,
    });
    renderToday(dueIdeas(1));
    expect(screen.queryByText(question)).toBeNull();
    press("Keep");
  };

  it("comes after the first review and turns reminders on", async () => {
    finishReview(false);
    expect(screen.getByText(question)).toBeTruthy();
    press("Remind me");
    await act(async () => {});
    expect(useSettingsStore.getState().reminderEnabled).toBe(true);
    expect(screen.queryByText(question)).toBeNull();
  });

  it("isn't repeated after a no", () => {
    finishReview(false);
    press("No, thanks");
    expect(screen.queryByText(question)).toBeNull();
    expect(useSettingsStore.getState()).toMatchObject({
      reminderAsked: true,
      reminderEnabled: false,
    });
  });

  it("isn't asked again later", () => {
    finishReview(true);
    expect(screen.getByText("All done for today")).toBeTruthy();
    expect(screen.queryByText(question)).toBeNull();
  });
});

describe("states", () => {
  it("never looks empty while the library is loading", () => {
    renderToday([]);
    act(() => {
      useInsightsStore.setState({ hasHydrated: false });
    });
    expect(screen.getByText("Loading your ideas…")).toBeTruthy();
    expect(queryButton("Save your first idea")).toBeNull();
  });

  it("offers to save a first idea", () => {
    renderToday([], []);
    press("Save your first idea");
    expect(router.push).toHaveBeenCalledWith("/capture");
  });

  it("says when the first idea comes back", () => {
    renderToday([dueIdea("i1", { review: { step: 0, dueAt: "2026-01-16" } })]);
    expect(screen.getByText("Nothing due yet")).toBeTruthy();
    expect(
      screen.getByText("Your next ideas come back tomorrow."),
    ).toBeTruthy();
    expect(button("View details for Atomic Habits")).toBeTruthy();
    press("Add an idea");
    expect(router.push).toHaveBeenCalledWith("/capture");
  });

  it("names the day when all is done", () => {
    renderToday(dueIdeas(1));
    press("Keep");
    expect(screen.getByText("All done for today")).toBeTruthy();
    expect(
      screen.getByText("Your next ideas come back on Saturday."),
    ).toBeTruthy();
    expect(button("View details for Atomic Habits")).toBeTruthy();
  });

  it("promises no date when nothing is scheduled", () => {
    renderToday([dueIdea("i1", { review: { step: 1, dueAt: null } })]);
    expect(screen.getByText("Nothing due yet")).toBeTruthy();
    expect(screen.queryByText(/come back/)).toBeNull();
  });

  it("offers 5 more without saying how many are left", () => {
    renderToday(dueIdeas(13));
    for (let i = 0; i < 5; i++) {
      press("Keep");
      pause();
    }
    expect(screen.getByText("All done for today")).toBeTruthy();
    // The rest are overdue, so they are there tomorrow.
    expect(
      screen.getByText("Your next ideas come back tomorrow."),
    ).toBeTruthy();
    expect(screen.queryByText(/8|13/)).toBeNull();

    press("Review 5 more");
    for (let i = 0; i < 5; i++) {
      press("Keep");
      pause();
    }
    expect(screen.getByText("All done for today")).toBeTruthy();

    press("Review 5 more");
    for (let i = 0; i < 3; i++) {
      press("Keep");
      pause();
    }
    expect(queryButton("Review 5 more")).toBeNull();
  });
});
