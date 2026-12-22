import type { PropsWithChildren } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";

import { BookCard } from "@/components/BookCard";
import type { Book } from "@/types/book";

type TodayFinishedProps = PropsWithChildren<{
  hasReviewed: boolean;
  /** Reads after "come back": "tomorrow" or "on Saturday". */
  nextDay: string | null;
  currentBook?: Book;
  onReviewMore?: () => void;
}>;

export const TodayFinished = ({
  hasReviewed,
  nextDay,
  currentBook,
  onReviewMore,
  children,
}: TodayFinishedProps) => (
  <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 16, gap: 24 }}>
    <View className="items-center gap-3 rounded-card border border-border bg-surface p-screen">
      <Text className="text-center text-xl font-sansSemibold text-text">
        {hasReviewed ? "All done for today" : "Nothing due yet"}
      </Text>
      {nextDay ? (
        <Text className="text-center text-base font-sans text-text-muted">
          Your next ideas come back {nextDay}.
        </Text>
      ) : null}
      {onReviewMore ? (
        <Pressable
          onPress={onReviewMore}
          accessibilityRole="button"
          accessibilityLabel="Review 5 more"
          className="mt-2 rounded-control border border-brand px-screen py-field"
        >
          <Text className="text-base font-sansSemibold text-brand">
            Review 5 more
          </Text>
        </Pressable>
      ) : null}
      {hasReviewed ? null : (
        <Pressable
          onPress={() => router.push("/capture")}
          accessibilityRole="button"
          accessibilityLabel="Add an idea"
          className="mt-2 rounded-control bg-brand px-screen py-field"
        >
          <Text className="text-base font-sansSemibold text-text-inverse">
            Add an idea
          </Text>
        </Pressable>
      )}
    </View>

    {children}

    {currentBook ? (
      <View className="gap-2">
        <Text className="text-sm font-sansMedium text-text-muted">
          Continue reading
        </Text>
        <BookCard book={currentBook} />
      </View>
    ) : null}
  </ScrollView>
);
