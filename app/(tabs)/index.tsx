import { useCallback, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import dayjs from "dayjs";

import {
  ExperimentCard,
  type ExperimentAnswer,
} from "@/components/today/ExperimentCard";
import { ReminderQuestion } from "@/components/today/ReminderQuestion";
import { ReviewCard } from "@/components/today/ReviewCard";
import { TodayFinished } from "@/components/today/TodayFinished";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import type { Insight, ReviewOutcome } from "@/types/insight";
import { sortBooksForList } from "@/utils/helpers";
import { addDays, describeDay } from "@/utils/localDate";
import { getNextDueDate, getTodayReview } from "@/utils/review";
import { useToday } from "@/utils/useToday";

/** A second tap this soon was meant for the card that just left. */
const DOUBLE_TAP_MS = 400;

type Card = { type: "experiment" | "review"; id: string };
type Undo = { snapshot: Insight; message: string };

const isSameCard = (a: Card, b: Card | null) =>
  a.type === b?.type && a.id === b.id;

export const TodayScreen = () => {
  const today = useToday();
  const { books, hasHydrated: areBooksReady } = useBooksStore();
  const {
    insights,
    hasHydrated: areIdeasReady,
    reviewInsight,
    answerExperiment,
    restoreInsight,
  } = useInsightsStore();

  const [extra, setExtra] = useState({ day: today, cards: 0 });
  const [undo, setUndo] = useState<Undo | null>(null);
  // Stays on screen while the reader writes, even if the day changes.
  const [writingOn, setWritingOn] = useState<Card | null>(null);
  const lastActionAt = useRef(-Infinity);

  useFocusEffect(useCallback(() => () => setUndo(null), []));

  if (!areBooksReady || !areIdeasReady) {
    return (
      <View className="flex-1 items-center justify-center bg-surface-screen">
        <Text className="text-sm font-sans text-text-muted">
          Loading your ideas…
        </Text>
      </View>
    );
  }

  if (insights.length === 0) {
    return (
      <View className="flex-1 items-center justify-center gap-6 bg-surface-screen px-8">
        <Text className="text-center text-xl font-sansSemibold text-text">
          Save ideas from the books you read, and they come back to you a few at
          a time.
        </Text>
        <Pressable
          onPress={() => router.push("/capture")}
          accessibilityRole="button"
          accessibilityLabel="Save your first idea"
          className="rounded-control bg-brand px-screen py-button"
        >
          <Text className="text-base font-sansSemibold text-text-inverse">
            Save your first idea
          </Text>
        </Pressable>
      </View>
    );
  }

  const { experiments, cards, reviewedToday, hasMore } = getTodayReview({
    insights,
    books,
    today,
    extraCards: extra.day === today ? extra.cards : 0,
  });

  const queue: Card[] = [
    ...experiments.map(({ id }) => ({ type: "experiment" as const, id })),
    ...cards.map(({ id }) => ({ type: "review" as const, id })),
  ];
  const isWritingOnExisting = insights.some(({ id }) => id === writingOn?.id);
  const card = isWritingOnExisting ? writingOn : (queue[0] ?? null);
  const insight = insights.find(({ id }) => id === card?.id);
  const bookTitle = books.find(({ id }) => id === insight?.bookId)?.title;

  const act = (snapshot: Insight, message: string, action: () => void) => {
    const now = performance.now();
    if (now - lastActionAt.current < DOUBLE_TAP_MS) return;
    lastActionAt.current = now;

    action();
    setWritingOn(null);
    setUndo({ snapshot, message });
  };

  const review = (reviewed: Insight, outcome: ReviewOutcome, text?: string) => {
    const messages: Record<ReviewOutcome, string> = {
      keep: "Kept",
      sharpen: "Saved in your own words",
      apply: "Readnest will ask in a week",
      letgo: "Won’t come back. It’s still in your ideas",
    };
    act(reviewed, messages[outcome], () =>
      reviewInsight(reviewed.id, outcome, {
        note: outcome === "sharpen" ? text : undefined,
        experiment: outcome === "apply" ? text : undefined,
      }),
    );
  };

  const answer = (
    tried: Insight,
    result: ExperimentAnswer,
    reflection: string,
  ) =>
    act(
      tried,
      result === "notyet" ? "Readnest will ask again in a week" : "Saved",
      () => answerExperiment(tried.id, result, reflection),
    );

  // Ideas over the daily limit are still due tomorrow.
  const nextDate = hasMore
    ? addDays(today, 1)
    : getNextDueDate(insights, today);
  const [firstBook] = sortBooksForList(books);

  const trackWriting = (isWriting: boolean) =>
    setWritingOn((current) => {
      if (!isWriting) return null;
      return card && isSameCard(card, current) ? current : card;
    });

  return (
    <View className="flex-1 bg-surface-screen">
      <View className="flex-row items-center justify-between px-screen pt-4">
        <Text className="text-base font-sansSemibold text-text">
          {dayjs(today).format("dddd")}
        </Text>
        {card?.type === "review" ? (
          <Text className="text-sm font-sansMedium text-text-muted">
            {`${reviewedToday + 1} of ${reviewedToday + Math.max(1, cards.length)}`}
          </Text>
        ) : null}
      </View>

      <View className="flex-1">
        {card && insight ? (
          card.type === "experiment" ? (
            <ExperimentCard
              key={`experiment-${insight.id}`}
              insight={insight}
              bookTitle={bookTitle}
              onAnswer={(result, reflection) =>
                answer(insight, result, reflection)
              }
              onWritingChange={trackWriting}
            />
          ) : (
            <ReviewCard
              key={`review-${insight.id}`}
              insight={insight}
              bookTitle={bookTitle}
              onReview={(outcome, text) => review(insight, outcome, text)}
              onWritingChange={trackWriting}
            />
          )
        ) : (
          <TodayFinished
            hasReviewed={reviewedToday > 0}
            nextDay={nextDate && describeDay(nextDate, today)}
            currentBook={
              firstBook?.status === "reading" ? firstBook : undefined
            }
            onReviewMore={
              hasMore
                ? () => setExtra({ day: today, cards: reviewedToday })
                : undefined
            }
          >
            {reviewedToday > 0 ? <ReminderQuestion /> : null}
          </TodayFinished>
        )}
      </View>

      {/* Keeps its height, so the buttons above don't move between cards. */}
      <View
        accessibilityLiveRegion="polite"
        className={`min-h-12 flex-row items-center justify-between gap-3 px-screen ${
          undo ? "border-t border-border bg-surface" : ""
        }`}
      >
        {undo ? (
          <>
            <Text
              className="flex-1 text-sm font-sans text-text-muted"
              numberOfLines={2}
            >
              {undo.message}
            </Text>
            <Pressable
              onPress={() => {
                restoreInsight(undo.snapshot);
                setWritingOn(null);
                setUndo(null);
              }}
              accessibilityRole="button"
              accessibilityLabel="Undo"
              hitSlop={12}
              className="px-2 py-1"
            >
              <Text className="text-sm font-sansSemibold text-brand">Undo</Text>
            </Pressable>
          </>
        ) : null}
      </View>
    </View>
  );
};

export default TodayScreen;
