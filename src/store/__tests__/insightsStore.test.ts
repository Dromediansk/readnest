import { randomUUID } from "expo-crypto";

import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { makeBook, makeInsight, resetFactoryCounter } from "@/test-utils/factories";
import type { Insight } from "@/types/insight";

const getInsight = (id: string): Insight =>
  useInsightsStore.getState().insights.find((insight) => insight.id === id)!;

beforeEach(() => {
  resetFactoryCounter();
  useBooksStore.setState({ books: [], hasHydrated: true });
  useInsightsStore.setState({ insights: [], hasHydrated: true });
  jest.useFakeTimers();
  jest.setSystemTime(new Date("2026-01-15T12:00:00.000Z"));
});

afterEach(() => {
  jest.useRealTimers();
});

describe("insightsStore", () => {
  describe("addInsight", () => {
    it("creates an insight with UUID, trimmed content, and normalized tags", () => {
      jest.mocked(randomUUID).mockReturnValueOnce("det-uuid-1");

      const book = makeBook({ id: "bk-1" });
      useBooksStore.setState({ books: [book], hasHydrated: true });

      useInsightsStore
        .getState()
        .addInsight("bk-1", { content: "  Great book  ", tags: "Sci-Fi, space" });

      const insights = useInsightsStore.getState().insights;
      expect(insights).toHaveLength(1);
      expect(insights[0]).toEqual({
        id: "det-uuid-1",
        bookId: "bk-1",
        content: "Great book",
        tags: ["sci-fi", "space"],
        createdAt: "2026-01-15T12:00:00.000Z",
        source: "typed",
        review: { step: 0, dueAt: "2026-01-16" },
      });
    });

    it("stores how a scanned quote was captured", () => {
      useInsightsStore.getState().addInsight("bk-1", {
        content: "A",
        kind: "quote",
        source: "scan",
        page: 27,
      });

      expect(useInsightsStore.getState().insights[0]).toMatchObject({
        kind: "quote",
        source: "scan",
        page: 27,
        review: { step: 0, dueAt: "2026-01-16" },
      });
    });

    it("prepends the insight to the insights array", () => {
      const book = makeBook({ id: "bk-1" });
      useBooksStore.setState({ books: [book], hasHydrated: true });

      const existing = makeInsight({ id: "old", bookId: "bk-1" });
      useInsightsStore.setState({
        insights: [existing],
        hasHydrated: true,
      });

      useInsightsStore
        .getState()
        .addInsight("bk-1", { content: "New insight" });

      const insights = useInsightsStore.getState().insights;
      expect(insights).toHaveLength(2);
      expect(insights[1].id).toBe("old");
    });

    it("attaches the insight ID to the book's insightIds", () => {
      jest.mocked(randomUUID).mockReturnValueOnce("new-ins-id");

      const book = makeBook({ id: "bk-1", insightIds: [] });
      useBooksStore.setState({ books: [book], hasHydrated: true });

      useInsightsStore
        .getState()
        .addInsight("bk-1", { content: "Insight text" });

      const updatedBook = useBooksStore.getState().books[0];
      expect(updatedBook.insightIds).toContain("new-ins-id");
    });

    it("updates the book's updatedAt timestamp", () => {
      const book = makeBook({
        id: "bk-1",
        updatedAt: "2025-01-01T00:00:00.000Z",
      });
      useBooksStore.setState({ books: [book], hasHydrated: true });

      useInsightsStore
        .getState()
        .addInsight("bk-1", { content: "Insight text" });

      const updatedBook = useBooksStore.getState().books[0];
      expect(updatedBook.updatedAt).toBe("2026-01-15T12:00:00.000Z");
    });

    it("skips adding if content is empty or whitespace-only", () => {
      const book = makeBook({ id: "bk-1" });
      useBooksStore.setState({ books: [book], hasHydrated: true });

      useInsightsStore.getState().addInsight("bk-1", { content: "" });
      useInsightsStore.getState().addInsight("bk-1", { content: "   " });

      expect(useInsightsStore.getState().insights).toHaveLength(0);
    });

    it("normalizes tags from array input", () => {
      const book = makeBook({ id: "bk-1" });
      useBooksStore.setState({ books: [book], hasHydrated: true });

      useInsightsStore
        .getState()
        .addInsight("bk-1", { content: "Text", tags: ["Sci-Fi", " Space "] });

      const insight = useInsightsStore.getState().insights[0];
      expect(insight.tags).toEqual(["sci-fi", "space"]);
    });

    it("handles missing tags", () => {
      const book = makeBook({ id: "bk-1" });
      useBooksStore.setState({ books: [book], hasHydrated: true });

      useInsightsStore.getState().addInsight("bk-1", { content: "No tags" });

      const insight = useInsightsStore.getState().insights[0];
      expect(insight.tags).toEqual([]);
    });
  });

  describe("updateInsight", () => {
    it("updates content (trimmed) for matching bookId + insightId", () => {
      const insight = makeInsight({
        id: "ins-1",
        bookId: "bk-1",
        content: "Old content",
      });
      useInsightsStore.setState({
        insights: [insight],
        hasHydrated: true,
      });

      useInsightsStore
        .getState()
        .updateInsight("bk-1", "ins-1", { content: "  New content  " });

      expect(useInsightsStore.getState().insights[0].content).toBe(
        "New content",
      );
    });

    it("updates tags (normalized) when provided", () => {
      const insight = makeInsight({
        id: "ins-1",
        bookId: "bk-1",
        tags: ["old"],
      });
      useInsightsStore.setState({
        insights: [insight],
        hasHydrated: true,
      });

      useInsightsStore
        .getState()
        .updateInsight("bk-1", "ins-1", { tags: "New-Tag, Another" });

      expect(useInsightsStore.getState().insights[0].tags).toEqual([
        "new-tag",
        "another",
      ]);
    });

    it("preserves existing content if update content is empty string", () => {
      const insight = makeInsight({
        id: "ins-1",
        bookId: "bk-1",
        content: "Keep this",
      });
      useInsightsStore.setState({
        insights: [insight],
        hasHydrated: true,
      });

      useInsightsStore
        .getState()
        .updateInsight("bk-1", "ins-1", { content: "" });

      expect(useInsightsStore.getState().insights[0].content).toBe(
        "Keep this",
      );
    });

    it("preserves existing tags if updates.tags is undefined", () => {
      const insight = makeInsight({
        id: "ins-1",
        bookId: "bk-1",
        tags: ["keep"],
      });
      useInsightsStore.setState({
        insights: [insight],
        hasHydrated: true,
      });

      useInsightsStore
        .getState()
        .updateInsight("bk-1", "ins-1", { content: "Updated" });

      expect(useInsightsStore.getState().insights[0].tags).toEqual(["keep"]);
    });

    it("does not update if bookId does not match", () => {
      const insight = makeInsight({
        id: "ins-1",
        bookId: "bk-1",
        content: "Original",
      });
      useInsightsStore.setState({
        insights: [insight],
        hasHydrated: true,
      });

      useInsightsStore
        .getState()
        .updateInsight("bk-wrong", "ins-1", { content: "Nope" });

      expect(useInsightsStore.getState().insights[0].content).toBe("Original");
    });
  });

  describe("updateInsight details", () => {
    it("sets and removes the kind, page and note", () => {
      useInsightsStore.setState({
        insights: [makeInsight({ id: "ins-1", bookId: "bk-1" })],
      });
      const { updateInsight } = useInsightsStore.getState();

      updateInsight("bk-1", "ins-1", { kind: "quote", page: 5, note: " Mine " });
      expect(getInsight("ins-1")).toMatchObject({
        kind: "quote",
        page: 5,
        note: "Mine",
        updatedAt: "2026-01-15T12:00:00.000Z",
      });

      updateInsight("bk-1", "ins-1", { page: null, note: null });
      expect(getInsight("ins-1")).not.toHaveProperty("page");
      expect(getInsight("ins-1")).not.toHaveProperty("note");
      expect(getInsight("ins-1").kind).toBe("quote");
    });
  });

  describe("reviewing", () => {
    const seed = (overrides: Partial<Insight> = {}) => {
      const insight = makeInsight({
        id: "ins-1",
        bookId: "bk-1",
        content: "Original",
        review: { step: 0, dueAt: "2026-01-15" },
        ...overrides,
      });
      useInsightsStore.setState({ insights: [insight] });
      return insight;
    };
    const store = () => useInsightsStore.getState();

    it.each(["keep", "sharpen", "apply", "letgo"] as const)(
      "%s never changes the text",
      (outcome) => {
        seed();
        store().reviewInsight("ins-1", outcome, {
          note: "Mine",
          experiment: "Try it",
        });
        expect(getInsight("ins-1").content).toBe("Original");
        expect(getInsight("ins-1").review?.lastOutcome).toBe(outcome);
      },
    );

    it("keep moves to the next step without adding anything", () => {
      seed();
      store().reviewInsight("ins-1", "keep");
      expect(getInsight("ins-1").review).toMatchObject({
        step: 1,
        dueAt: "2026-01-17",
      });
      expect(getInsight("ins-1")).not.toHaveProperty("note");
      expect(getInsight("ins-1")).not.toHaveProperty("experiment");
    });

    it("sharpen saves the reader's own words", () => {
      seed({ note: "Old" });
      store().reviewInsight("ins-1", "sharpen", { note: " Mine " });
      expect(getInsight("ins-1").note).toBe("Mine");
    });

    it("apply starts an experiment and replaces an earlier one", () => {
      seed({
        experiment: {
          note: "Old",
          startedAt: "2026-01-01T00:00:00.000Z",
          reflectAt: "2026-01-08",
          result: "worked",
        },
      });
      store().reviewInsight("ins-1", "apply", { experiment: " Try it " });
      expect(getInsight("ins-1").experiment).toEqual({
        note: "Try it",
        startedAt: "2026-01-15T12:00:00.000Z",
        reflectAt: "2026-01-22",
      });
    });

    it("let go keeps the idea in the library", () => {
      seed();
      store().reviewInsight("ins-1", "letgo");
      expect(getInsight("ins-1").review?.dueAt).toBeNull();
    });

    it("closes an experiment with a result and reflection", () => {
      seed({
        experiment: {
          note: "Try it",
          startedAt: "2026-01-08T00:00:00.000Z",
          reflectAt: "2026-01-15",
        },
      });
      store().answerExperiment("ins-1", "worked", " Daily now ");
      expect(getInsight("ins-1").experiment).toMatchObject({
        result: "worked",
        reflection: "Daily now",
      });
    });

    it("asks again in 7 days when the answer is not yet", () => {
      seed({
        experiment: {
          note: "Try it",
          startedAt: "2026-01-08T00:00:00.000Z",
          reflectAt: "2026-01-15",
        },
      });
      store().answerExperiment("ins-1", "notyet");
      expect(getInsight("ins-1").experiment?.reflectAt).toBe("2026-01-22");
      expect(getInsight("ins-1").experiment).not.toHaveProperty("result");
    });

    it("brings back an idea that was let go", () => {
      seed({ review: { step: 3, dueAt: null } });
      store().restartReview("ins-1");
      expect(getInsight("ins-1").review).toEqual({
        step: 0,
        dueAt: "2026-01-16",
      });
    });

    it("restores the exact state for undo", () => {
      const before = seed();
      store().reviewInsight("ins-1", "apply", { experiment: "Try it" });
      store().restoreInsight(before);
      expect(getInsight("ins-1")).toEqual(before);
    });
  });

  describe("deleteInsight", () => {
    it("removes the insight from the insights array", () => {
      const insight = makeInsight({ id: "ins-1", bookId: "bk-1" });
      useInsightsStore.setState({
        insights: [insight],
        hasHydrated: true,
      });

      useInsightsStore.getState().deleteInsight("bk-1", "ins-1");

      expect(useInsightsStore.getState().insights).toHaveLength(0);
    });

    it("removes the insight ID from the book's insightIds", () => {
      const book = makeBook({ id: "bk-1", insightIds: ["ins-1", "ins-2"] });
      useBooksStore.setState({ books: [book], hasHydrated: true });

      const insight = makeInsight({ id: "ins-1", bookId: "bk-1" });
      useInsightsStore.setState({
        insights: [insight],
        hasHydrated: true,
      });

      useInsightsStore.getState().deleteInsight("bk-1", "ins-1");

      const updatedBook = useBooksStore.getState().books[0];
      expect(updatedBook.insightIds).toEqual(["ins-2"]);
    });

    it("updates the book's updatedAt timestamp", () => {
      const book = makeBook({
        id: "bk-1",
        insightIds: ["ins-1"],
        updatedAt: "2025-01-01T00:00:00.000Z",
      });
      useBooksStore.setState({ books: [book], hasHydrated: true });

      const insight = makeInsight({ id: "ins-1", bookId: "bk-1" });
      useInsightsStore.setState({
        insights: [insight],
        hasHydrated: true,
      });

      useInsightsStore.getState().deleteInsight("bk-1", "ins-1");

      const updatedBook = useBooksStore.getState().books[0];
      expect(updatedBook.updatedAt).toBe("2026-01-15T12:00:00.000Z");
    });
  });

  describe("getInsightsByBookId", () => {
    it("returns all insights matching the bookId", () => {
      useInsightsStore.setState({
        insights: [
          makeInsight({ id: "ins-1", bookId: "bk-1" }),
          makeInsight({ id: "ins-2", bookId: "bk-1" }),
          makeInsight({ id: "ins-3", bookId: "bk-2" }),
        ],
        hasHydrated: true,
      });

      const result = useInsightsStore.getState().getInsightsByBookId("bk-1");
      expect(result).toHaveLength(2);
      expect(result.map((i) => i.id)).toEqual(["ins-1", "ins-2"]);
    });

    it("returns empty array if none match", () => {
      const result = useInsightsStore.getState().getInsightsByBookId("none");
      expect(result).toEqual([]);
    });
  });

  describe("getInsightsByIds", () => {
    it("returns insights matching any of the given IDs", () => {
      useInsightsStore.setState({
        insights: [
          makeInsight({ id: "ins-1", bookId: "bk-1" }),
          makeInsight({ id: "ins-2", bookId: "bk-1" }),
          makeInsight({ id: "ins-3", bookId: "bk-2" }),
        ],
        hasHydrated: true,
      });

      const result = useInsightsStore
        .getState()
        .getInsightsByIds(["ins-1", "ins-3"]);
      expect(result).toHaveLength(2);
      expect(result.map((i) => i.id)).toEqual(["ins-1", "ins-3"]);
    });

    it("returns empty array for empty IDs input", () => {
      const result = useInsightsStore.getState().getInsightsByIds([]);
      expect(result).toEqual([]);
    });
  });
});
