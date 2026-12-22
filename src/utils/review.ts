import type { Book } from "@/types/book";
import type { Insight, InsightReview, ReviewOutcome } from "@/types/insight";
import { toTime } from "@/utils/helpers";
import { addDays, toLocalDate } from "@/utils/localDate";

export const CARDS_PER_DAY = 5;

const FIRST_GAPS = [1, 2, 4, 9];
const MAX_GAP = 180;
const SPREAD_FIRST_DAY = 5;
const SPREAD_PER_DAY = 2;

/** Days between the previous review (or capture) and the review at `step`. */
export const gapForStep = (step: number): number => {
  if (step < FIRST_GAPS.length) return FIRST_GAPS[step];
  const lastGap = FIRST_GAPS[FIRST_GAPS.length - 1];
  return Math.min(lastGap * 2 ** (step - FIRST_GAPS.length + 1), MAX_GAP);
};

export const newReview = (today: string): InsightReview => ({
  step: 0,
  dueAt: addDays(today, gapForStep(0)),
});

export const advanceReview = (
  review: InsightReview,
  outcome: ReviewOutcome,
  now: Date,
): InsightReview => {
  const reviewed = { lastReviewedAt: now.toISOString(), lastOutcome: outcome };
  if (outcome === "letgo") {
    return { step: review.step, dueAt: null, ...reviewed };
  }

  const step = review.step + 1;
  return {
    step,
    dueAt: addDays(toLocalDate(now), gapForStep(step)),
    ...reviewed,
  };
};

const byOldest = (a: Insight, b: Insight) =>
  toTime(a.createdAt) - toTime(b.createdAt);

/**
 * Schedules ideas saved before reviews existed. They come back gradually, so
 * the whole library isn't due on the first morning.
 */
export const spreadReviews = (
  insights: Insight[],
  today: string,
): Insight[] => {
  const dueById = new Map(
    insights
      .filter((insight) => !insight.review)
      .sort(byOldest)
      .map((insight, index) => {
        const day =
          index < SPREAD_FIRST_DAY
            ? 0
            : 1 + Math.floor((index - SPREAD_FIRST_DAY) / SPREAD_PER_DAY);
        return [insight.id, addDays(today, day)] as const;
      }),
  );

  return insights.map((insight) =>
    insight.review
      ? insight
      : {
          ...insight,
          review: { step: 0, dueAt: dueById.get(insight.id) ?? today },
        },
  );
};

// `source` is only set on ideas captured since reviews exist.
const isNewIdea = (insight: Insight) =>
  insight.source !== undefined && insight.review?.step === 0;

const isExperimentDue = ({ experiment }: Insight, today: string) =>
  !!experiment && !experiment.result && experiment.reflectAt <= today;

export type TodayReview = {
  experiments: Insight[];
  cards: Insight[];
  reviewedToday: number;
  hasMore: boolean;
};

type TodayReviewInput = {
  insights: Insight[];
  books: Book[];
  today: string;
  extraCards?: number;
};

export const getTodayReview = ({
  insights,
  books,
  today,
  extraCards = 0,
}: TodayReviewInput): TodayReview => {
  const readingIds = new Set(
    books.filter((book) => book.status === "reading").map((book) => book.id),
  );

  const reviewedToday = insights.filter(
    ({ review }) =>
      review?.lastReviewedAt &&
      toLocalDate(new Date(review.lastReviewedAt)) === today,
  ).length;

  const due = insights
    .filter(({ review }) => !!review?.dueAt && review.dueAt <= today)
    .sort(
      (a, b) =>
        Number(isNewIdea(b)) - Number(isNewIdea(a)) ||
        a.review!.dueAt!.localeCompare(b.review!.dueAt!) ||
        Number(readingIds.has(b.bookId)) - Number(readingIds.has(a.bookId)) ||
        byOldest(a, b),
    );

  const cards = due.slice(
    0,
    Math.max(0, CARDS_PER_DAY + extraCards - reviewedToday),
  );

  return {
    experiments: insights.filter((insight) => isExperimentDue(insight, today)),
    cards,
    reviewedToday,
    hasMore: due.length > cards.length,
  };
};

export const getNextDueDate = (
  insights: Insight[],
  today: string,
): string | null =>
  insights
    .map((insight) => insight.review?.dueAt)
    .filter((dueAt): dueAt is string => !!dueAt && dueAt > today)
    .sort()[0] ?? null;
