import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { useBooksStore } from "@/store/booksStore";
import type {
  Insight,
  InsightKind,
  InsightSource,
  ReviewOutcome,
} from "@/types/insight";
import { randomUUID } from "expo-crypto";
import { normalizeTags } from "@/utils/tags";
import { addDays, toLocalDate } from "@/utils/localDate";
import { advanceReview, newReview, spreadReviews } from "@/utils/review";

const EXPERIMENT_DAYS = 7;

type InsightInput = {
  content: string;
  tags?: string[] | string;
  kind?: InsightKind;
  source?: InsightSource;
  page?: number;
};

/** null removes the value. */
type InsightUpdates = {
  content?: string;
  tags?: string[] | string;
  kind?: InsightKind;
  page?: number | null;
  note?: string | null;
};

type ReviewInput = { note?: string; experiment?: string };

type ExperimentAnswer = "worked" | "didnt" | "notyet";

type InsightsState = {
  insights: Insight[];
  hasHydrated: boolean;
  addInsight: (bookId: string, insight: InsightInput) => void;
  updateInsight: (
    bookId: string,
    insightId: string,
    updates: InsightUpdates,
  ) => void;
  deleteInsight: (bookId: string, insightId: string) => void;
  reviewInsight: (
    insightId: string,
    outcome: ReviewOutcome,
    input?: ReviewInput,
  ) => void;
  answerExperiment: (
    insightId: string,
    answer: ExperimentAnswer,
    reflection?: string,
  ) => void;
  restartReview: (insightId: string) => void;
  restoreInsight: (snapshot: Insight) => void;
  setInsights: (insights: Insight[]) => void;
  setHasHydrated: (hasHydrated: boolean) => void;
  getInsightsByBookId: (bookId: string) => Insight[];
  getInsightsByIds: (ids: string[]) => Insight[];
};

/** Reviews were added in version 1. Every stored idea must survive. */
const migrateInsights = (persisted: unknown): { insights: Insight[] } => {
  const stored = (persisted as { insights?: unknown } | null)?.insights;
  const insights = (Array.isArray(stored) ? stored : [])
    .filter((insight) => !!insight && typeof insight === "object")
    .map((insight) => ({ ...insight, tags: insight.tags ?? [] }) as Insight);

  return { insights: spreadReviews(insights, toLocalDate(new Date())) };
};

const replaceById = (
  insights: Insight[],
  insightId: string,
  update: (insight: Insight) => Insight,
) =>
  insights.map((insight) =>
    insight.id === insightId ? update(insight) : insight,
  );

export const useInsightsStore = create<InsightsState>()(
  persist(
    (set, get) => ({
      insights: [],
      hasHydrated: false,

      setInsights: (insights) => set({ insights }),
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),

      getInsightsByBookId: (bookId) =>
        get().insights.filter((insight) => insight.bookId === bookId),

      getInsightsByIds: (ids) => {
        if (!ids.length) return [];
        const idSet = new Set(ids);
        return get().insights.filter((insight) => idSet.has(insight.id));
      },

      addInsight: (bookId, insight) => {
        const content = insight.content.trim();
        if (!content) return;

        const now = new Date();
        const nowIso = now.toISOString();

        const newInsight: Insight = {
          id: randomUUID(),
          bookId,
          content,
          tags: normalizeTags(insight.tags),
          createdAt: nowIso,
          source: insight.source ?? "typed",
          ...(insight.kind && { kind: insight.kind }),
          ...(insight.page !== undefined && { page: insight.page }),
          review: newReview(toLocalDate(now)),
        };

        set((state) => ({
          insights: [newInsight, ...state.insights],
        }));

        // Attach the insight id to the book.
        useBooksStore.setState((state) => ({
          books: state.books.map((book) => {
            if (book.id !== bookId) return book;
            const existing = Array.isArray(book.insightIds)
              ? book.insightIds
              : [];
            if (existing.includes(newInsight.id)) return book;
            return {
              ...book,
              insightIds: [...existing, newInsight.id],
              updatedAt: nowIso,
            };
          }),
        }));
      },

      updateInsight: (bookId, insightId, updates) => {
        const nextContent =
          typeof updates.content === "string"
            ? updates.content.trim()
            : undefined;

        set((state) => ({
          insights: state.insights.map((insight) => {
            if (insight.id !== insightId) return insight;
            if (insight.bookId !== bookId) return insight;

            const next: Insight = {
              ...insight,
              updatedAt: new Date().toISOString(),
              content:
                nextContent && nextContent.length > 0
                  ? nextContent
                  : insight.content,
              tags:
                updates.tags === undefined
                  ? insight.tags
                  : normalizeTags(updates.tags),
            };

            if (updates.kind) next.kind = updates.kind;
            if (updates.page === null) delete next.page;
            else if (updates.page !== undefined) next.page = updates.page;

            const note = updates.note?.trim();
            if (note) next.note = note;
            else if (updates.note !== undefined) delete next.note;

            return next;
          }),
        }));
      },

      reviewInsight: (insightId, outcome, input = {}) => {
        const now = new Date();
        const today = toLocalDate(now);
        const note = input.note?.trim();
        const experiment = input.experiment?.trim();

        set((state) => ({
          insights: replaceById(state.insights, insightId, (insight) => ({
            ...insight,
            updatedAt: now.toISOString(),
            review: advanceReview(
              insight.review ?? { step: 0, dueAt: today },
              outcome,
              now,
            ),
            ...(outcome === "sharpen" && note && { note }),
            ...(outcome === "apply" &&
              experiment && {
                experiment: {
                  note: experiment,
                  startedAt: now.toISOString(),
                  reflectAt: addDays(today, EXPERIMENT_DAYS),
                },
              }),
          })),
        }));
      },

      answerExperiment: (insightId, answer, reflection) => {
        const now = new Date();
        const text = reflection?.trim();

        set((state) => ({
          insights: replaceById(state.insights, insightId, (insight) => {
            if (!insight.experiment) return insight;
            return {
              ...insight,
              updatedAt: now.toISOString(),
              experiment: {
                ...insight.experiment,
                ...(text && { reflection: text }),
                ...(answer === "notyet"
                  ? { reflectAt: addDays(toLocalDate(now), EXPERIMENT_DAYS) }
                  : { result: answer }),
              },
            };
          }),
        }));
      },

      restartReview: (insightId) => {
        const now = new Date();
        set((state) => ({
          insights: replaceById(state.insights, insightId, (insight) => ({
            ...insight,
            updatedAt: now.toISOString(),
            review: newReview(toLocalDate(now)),
          })),
        }));
      },

      restoreInsight: (snapshot) =>
        set((state) => ({
          insights: replaceById(state.insights, snapshot.id, () => snapshot),
        })),

      deleteInsight: (bookId, insightId) => {
        const nowIso = new Date().toISOString();

        // 1) Remove the insight content from the global insights list.
        set((state) => ({
          insights: state.insights.filter(
            (insight) => insight.id !== insightId,
          ),
        }));

        // 2) Detach the reference from the book.
        useBooksStore.setState((state) => ({
          books: state.books.map((book) => {
            if (book.id !== bookId) return book;
            const existing = Array.isArray(book.insightIds)
              ? book.insightIds
              : [];
            if (!existing.includes(insightId)) return book;
            return {
              ...book,
              insightIds: existing.filter((id) => id !== insightId),
              updatedAt: nowIso,
            };
          }),
        }));
      },
    }),
    {
      name: "insights-store-v1",
      version: 1,
      migrate: (persisted, version) =>
        version < 1
          ? migrateInsights(persisted)
          : (persisted as { insights: Insight[] }),
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ insights: state.insights }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);
