export type ReviewOutcome = "keep" | "sharpen" | "apply" | "letgo";
export type InsightKind = "quote" | "idea";
export type InsightSource = "typed" | "scan";

export type InsightReview = {
  /** Index of the next review in the schedule. */
  step: number;
  /** Local calendar date (YYYY-MM-DD). null = let go, no longer scheduled. */
  dueAt: string | null;
  lastReviewedAt?: string;
  lastOutcome?: ReviewOutcome;
};

export type InsightExperiment = {
  note: string;
  startedAt: string;
  /** Local calendar date (YYYY-MM-DD). */
  reflectAt: string;
  reflection?: string;
  /** Set once the reader has answered. */
  result?: "worked" | "didnt";
};

export type Insight = {
  id: string;
  bookId: string;
  tags: string[];
  content: string;
  createdAt: string;
  updatedAt?: string;
  /** Missing = saved before 1.1.0. */
  kind?: InsightKind;
  /** Missing = saved before 1.1.0. */
  source?: InsightSource;
  page?: number;
  /** The reader's own words, shown under the original. */
  note?: string;
  review?: InsightReview;
  experiment?: InsightExperiment;
};

export const INSIGHT_MODES = ["none", "add", "edit"] as const;
export type InsightMode = (typeof INSIGHT_MODES)[number];
