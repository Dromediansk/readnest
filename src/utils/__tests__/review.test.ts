import {
  advanceReview,
  gapForStep,
  getTodayReview,
  newReview,
  spreadReviews,
} from "@/utils/review";
import {
  makeBook,
  makeInsight,
  resetFactoryCounter,
} from "@/test-utils/factories";
import type { Insight } from "@/types/insight";

const TODAY = "2026-01-10";

const makeDue = (
  id: string,
  dueAt: string | null,
  rest: Partial<Insight> = {},
) => makeInsight({ id, review: { step: 1, dueAt }, ...rest });

const makeMany = (count: number) =>
  Array.from({ length: count }, (_, i) => makeDue(`i${i}`, TODAY));

const ids = (insights: Insight[]) => insights.map((insight) => insight.id);

beforeEach(resetFactoryCounter);

describe("schedule", () => {
  it("spaces reviews 1, 2, 4, 9, then doubles up to 180", () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8, 20].map(gapForStep)).toEqual([
      1, 2, 4, 9, 18, 36, 72, 144, 180, 180,
    ]);
  });

  it("starts a new idea at step 0, due tomorrow", () => {
    expect(newReview(TODAY)).toEqual({ step: 0, dueAt: "2026-01-11" });
  });

  it("counts the next gap from the day of a late review", () => {
    const now = new Date(2026, 0, 10, 9);
    expect(
      advanceReview({ step: 0, dueAt: "2026-01-02" }, "keep", now),
    ).toEqual({
      step: 1,
      dueAt: "2026-01-12",
      lastOutcome: "keep",
      lastReviewedAt: now.toISOString(),
    });
  });

  it.each(["sharpen", "apply"] as const)("%s advances like keep", (outcome) => {
    expect(
      advanceReview({ step: 1, dueAt: TODAY }, outcome, new Date(2026, 0, 10)),
    ).toMatchObject({ step: 2, dueAt: "2026-01-14", lastOutcome: outcome });
  });

  it("let go stops the schedule and keeps the step", () => {
    expect(
      advanceReview({ step: 2, dueAt: TODAY }, "letgo", new Date(2026, 0, 10)),
    ).toMatchObject({ step: 2, dueAt: null });
  });
});

describe("spreadReviews", () => {
  it("spreads 5 today, then 2 a day, oldest first", () => {
    const insights = Array.from({ length: 9 }, (_, i) =>
      makeInsight({
        id: `i${i}`,
        createdAt: `2025-01-0${i + 1}T00:00:00.000Z`,
      }),
    ).reverse();

    const result = spreadReviews(insights, TODAY);

    expect(ids(result)).toEqual(ids(insights));
    expect(
      Object.fromEntries(result.map((i) => [i.id, i.review?.dueAt])),
    ).toEqual({
      i0: "2026-01-10",
      i1: "2026-01-10",
      i2: "2026-01-10",
      i3: "2026-01-10",
      i4: "2026-01-10",
      i5: "2026-01-11",
      i6: "2026-01-11",
      i7: "2026-01-12",
      i8: "2026-01-12",
    });
  });

  it("leaves an existing schedule untouched", () => {
    const scheduled = makeDue("a", "2026-03-01");
    expect(spreadReviews([scheduled], TODAY)[0]).toBe(scheduled);
  });

  it("puts an unreadable date first", () => {
    const dated = Array.from({ length: 5 }, (_, i) =>
      makeInsight({ id: `d${i}` }),
    );
    const odd = makeInsight({ id: "odd", createdAt: "not a date" });

    const result = spreadReviews([...dated, odd], TODAY);

    expect(result.find((i) => i.id === "odd")?.review?.dueAt).toBe(TODAY);
    expect(result.find((i) => i.id === "d4")?.review?.dueAt).toBe("2026-01-11");
  });
});

describe("getTodayReview", () => {
  it("shows at most 5 cards and says when more are due", () => {
    const review = getTodayReview({
      insights: makeMany(6),
      books: [],
      today: TODAY,
    });
    expect(review.cards).toHaveLength(5);
    expect(review.hasMore).toBe(true);
  });

  it("has no more when everything due is shown", () => {
    const review = getTodayReview({
      insights: makeMany(5),
      books: [],
      today: TODAY,
    });
    expect(review.hasMore).toBe(false);
  });

  it("counts ideas already reviewed today", () => {
    const reviewed = ["x", "y"].map((id) =>
      makeInsight({
        id,
        review: {
          step: 2,
          dueAt: "2026-01-14",
          lastReviewedAt: new Date(2026, 0, 10, 0, 5).toISOString(),
        },
      }),
    );
    const review = getTodayReview({
      insights: [...reviewed, ...makeMany(6)],
      books: [],
      today: TODAY,
    });
    expect(review.reviewedToday).toBe(2);
    expect(review.cards).toHaveLength(3);
  });

  it("adds extra cards on request", () => {
    const review = getTodayReview({
      insights: makeMany(12),
      books: [],
      today: TODAY,
      extraCards: 5,
    });
    expect(review.cards).toHaveLength(10);
    expect(review.hasMore).toBe(true);
  });

  it("puts new ideas before an overdue backlog", () => {
    const review = getTodayReview({
      insights: [
        makeInsight({ id: "old", review: { step: 0, dueAt: "2025-12-01" } }),
        makeInsight({
          id: "new",
          source: "typed",
          review: { step: 0, dueAt: TODAY },
        }),
      ],
      books: [],
      today: TODAY,
    });
    expect(ids(review.cards)).toEqual(["new", "old"]);
  });

  it("orders by most overdue, then books being read, then oldest", () => {
    const books = [
      makeBook({ id: "reading", status: "reading" }),
      makeBook({ id: "finished", status: "finished" }),
    ];
    const review = getTodayReview({
      insights: [
        makeDue("finished-new", TODAY, {
          bookId: "finished",
          createdAt: "2025-06-01T00:00:00.000Z",
        }),
        makeDue("finished-old", TODAY, {
          bookId: "finished",
          createdAt: "2025-01-01T00:00:00.000Z",
        }),
        makeDue("reading", TODAY, { bookId: "reading" }),
        makeDue("overdue", "2026-01-05", { bookId: "finished" }),
      ],
      books,
      today: TODAY,
    });
    expect(ids(review.cards)).toEqual([
      "overdue",
      "reading",
      "finished-old",
      "finished-new",
    ]);
  });

  it("shows open experiments separately from the daily limit", () => {
    const experiment = { note: "Try", startedAt: "2026-01-03T00:00:00.000Z" };
    const review = getTodayReview({
      insights: [
        ...makeMany(5),
        makeDue("due", "2026-02-01", {
          experiment: { ...experiment, reflectAt: TODAY },
        }),
        makeDue("later", "2026-02-01", {
          experiment: { ...experiment, reflectAt: "2026-01-11" },
        }),
        makeDue("closed", "2026-02-01", {
          experiment: { ...experiment, reflectAt: TODAY, result: "worked" },
        }),
      ],
      books: [],
      today: TODAY,
    });
    expect(ids(review.experiments)).toEqual(["due"]);
    expect(review.cards).toHaveLength(5);
  });

  it("leaves out ideas that were let go or aren't due yet", () => {
    const review = getTodayReview({
      insights: [makeDue("gone", null), makeDue("later", "2026-01-11")],
      books: [],
      today: TODAY,
    });
    expect(review.cards).toEqual([]);
  });
});

describe("the next date", () => {
  const nextDate = (insights: Insight[]) =>
    getTodayReview({ insights, books: [], today: TODAY }).nextDate;

  it("is the earliest one after today", () => {
    expect(
      nextDate([
        makeDue("a", "2026-02-01"),
        makeDue("b", TODAY),
        makeDue("c", "2026-01-15"),
        makeDue("d", null),
      ]),
    ).toBe("2026-01-15");
  });

  it("is tomorrow when ideas are left over", () => {
    expect(nextDate(makeMany(6))).toBe("2026-01-11");
  });

  it("is missing when nothing is scheduled", () => {
    expect(nextDate([makeDue("a", null)])).toBeNull();
  });
});
