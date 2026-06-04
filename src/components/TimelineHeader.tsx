import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { LAST_N_DAYS } from "@/utils/contants";
import { isWithinLastNDays, sortByDateDesc } from "@/utils/helpers";
import { useMemo, useState } from "react";
import { Text, View } from "react-native";

export const TimelineHeader = () => {
  const { books } = useBooksStore();
  const { insights } = useInsightsStore();

  const [nowMs] = useState(() => Date.now());

  const { recentInsights, recentFinishedBooks, mostRecentInsight } =
    useMemo(() => {
      const recentInsights = insights.filter((insight) =>
        isWithinLastNDays(insight.createdAt, LAST_N_DAYS, nowMs),
      );

      const recentFinishedBooks = books.filter(
        (book) =>
          book.status === "finished" &&
          book.finishedAt &&
          isWithinLastNDays(book.finishedAt, LAST_N_DAYS, nowMs),
      );

      const mostRecentInsight = sortByDateDesc(
        recentInsights,
        (n) => n.createdAt,
      )[0];

      return {
        recentInsights,
        recentFinishedBooks,
        mostRecentInsight,
      };
    }, [books, insights, nowMs]);

  const hasRecentData =
    recentInsights.length > 0 || recentFinishedBooks.length > 0;

  return (
    <View className="bg-surface-screen pt-screen">
      <View className="px-4">
        <View className="rounded-card border border-border bg-surface px-card py-card">
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1">
              <Text className="text-base font-sansSemibold text-text">
                Last 3 months in your reading
              </Text>
              <Text className="mt-1 text-sm font-sans text-text-muted">
                A quick snapshot of your recent activity.
              </Text>
            </View>
          </View>

          {!hasRecentData ? (
            <Text className="mt-3 text-sm font-sans text-text-muted">
              Start reading and writing insights to see your summary.
            </Text>
          ) : (
            <View className="mt-4">
              <View className="flex-row gap-3">
                <View className="flex-1 rounded-control border border-info-border bg-info-bg px-card py-3">
                  <Text className="text-xs font-sansMedium text-info-text">
                    Insights written
                  </Text>
                  <Text className="mt-1 text-xl font-sansSemibold text-info-text">
                    {recentInsights.length}
                  </Text>
                </View>

                <View className="flex-1 rounded-control border border-success-border bg-success-bg px-card py-3">
                  <Text className="text-xs font-sansMedium text-success-text">
                    Books finished
                  </Text>
                  <Text className="mt-1 text-xl font-sansSemibold text-success-text">
                    {recentFinishedBooks.length}
                  </Text>
                </View>
              </View>

              <View className="mt-3 rounded-control border border-border bg-brand-subtle px-card py-3">
                <Text className="text-xs font-sansMedium text-brand">
                  Most recent insight
                </Text>
                {!!mostRecentInsight ? (
                  <Text
                    className="mt-2 text-sm font-sans text-text"
                    numberOfLines={3}
                  >
                    {mostRecentInsight.content}
                  </Text>
                ) : (
                  <Text className="mt-2 text-sm font-sans text-text-muted">
                    No insights in the last 3 months.
                  </Text>
                )}
              </View>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};
