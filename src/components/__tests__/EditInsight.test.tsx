import { fireEvent, render, screen } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";

import { EditInsightModal } from "../../../app/books/[id]/insights/[insightId]/edit";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { makeBook, makeInsight } from "@/test-utils/factories";
import { pressHeaderRight } from "@/test-utils/header";
import type { Insight } from "@/types/insight";

const seed = async (overrides: Partial<Insight> = {}) => {
  useBooksStore.setState({
    books: [makeBook({ id: "b1" })],
    hasHydrated: true,
  });
  useInsightsStore.setState({
    insights: [makeInsight({ id: "i1", bookId: "b1", ...overrides })],
    hasHydrated: true,
  });
  jest
    .mocked(useLocalSearchParams)
    .mockReturnValue({ id: "b1", insightId: "i1" });
  await render(<EditInsightModal />);
};

const insight = () => useInsightsStore.getState().insights[0];

describe("editing an idea", () => {
  it("changes the kind, page, note and tags", async () => {
    await seed({ page: 3 });
    await fireEvent.press(screen.getByRole("button", { name: "Quote" }));
    await fireEvent.changeText(screen.getByLabelText("Page number"), "41");
    await fireEvent.changeText(
      screen.getByLabelText("In your own words"),
      "Mine",
    );
    await fireEvent.changeText(screen.getByLabelText("Tags"), "habits");
    await pressHeaderRight();
    expect(insight()).toMatchObject({
      kind: "quote",
      page: 41,
      note: "Mine",
      tags: ["habits"],
    });
  });

  it("removes a cleared page and note", async () => {
    await seed({ page: 3, note: "Old" });
    await fireEvent.changeText(screen.getByLabelText("Page number"), "");
    await fireEvent.changeText(screen.getByLabelText("In your own words"), "");
    await pressHeaderRight();
    expect(insight()).not.toHaveProperty("page");
    expect(insight()).not.toHaveProperty("note");
  });

  it("doesn't guess the kind of an older idea", async () => {
    await seed();
    await fireEvent.changeText(screen.getByLabelText("Your idea"), "Changed");
    await pressHeaderRight();
    expect(insight().content).toBe("Changed");
    expect(insight()).not.toHaveProperty("kind");
  });

  it("brings back an idea that was let go", async () => {
    await seed({ review: { step: 3, dueAt: null } });
    await fireEvent.press(
      screen.getByRole("button", { name: "Bring back for review" }),
    );
    expect(insight().review).toMatchObject({ step: 0 });
    expect(insight().review?.dueAt).not.toBeNull();
    expect(
      screen.queryByRole("button", { name: "Bring back for review" }),
    ).toBeNull();
  });

  it("doesn't offer that for a scheduled idea", async () => {
    await seed({ review: { step: 1, dueAt: "2026-01-01" } });
    expect(
      screen.queryByRole("button", { name: "Bring back for review" }),
    ).toBeNull();
  });
});
