import { IdeaText } from "@/components/IdeaText";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { Insight as InsightType } from "@/types/insight";
import { formatRelativeTime } from "@/utils/helpers";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { FC, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";

type InsightProps = {
  bookId: string;
  insight: InsightType;
  onTagPress?: (tag: string) => void;
};

export const Insight: FC<InsightProps> = ({ bookId, insight, onTagPress }) => {
  const { hasHydrated } = useBooksStore();
  const { deleteInsight } = useInsightsStore();

  const [nowMs] = useState(() => Date.now());
  const dateLabel = formatRelativeTime(insight.createdAt, nowMs);

  const content = (
    <View className={hasHydrated ? undefined : "opacity-60"}>
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1">
          <IdeaText insight={insight} />
        </View>
      </View>

      <View className="mt-4 flex-row items-start justify-between gap-3">
        <View className="flex-1 flex-row flex-wrap gap-2">
          {insight.tags?.map((tag) =>
            onTagPress ? (
              <Pressable
                key={`${insight.id}:${tag}`}
                onPress={(event) => {
                  event.stopPropagation?.();
                  onTagPress(tag);
                }}
                className="rounded-full border border-border bg-surface px-2 py-1"
                accessibilityRole="button"
                accessibilityLabel={`Filter insights by tag ${tag}`}
                hitSlop={6}
              >
                <Text className="text-base font-sansMedium text-text px-2 py-1/2">
                  {tag}
                </Text>
              </Pressable>
            ) : (
              <View
                key={`${insight.id}:${tag}`}
                className="rounded-full border border-border bg-surface px-2 py-1"
              >
                <Text className="text-base font-sansMedium text-text px-2 py-1/2">
                  {tag}
                </Text>
              </View>
            ),
          )}
        </View>

        <Pressable
          onPress={(event) => {
            event.stopPropagation?.();
            if (!hasHydrated) return;

            Alert.alert("Delete insight?", "This action can’t be undone.", [
              { text: "Cancel", style: "cancel" },
              {
                text: "Delete",
                style: "destructive",
                onPress: () => deleteInsight(bookId, insight.id),
              },
            ]);
          }}
          disabled={!hasHydrated}
          className={
            hasHydrated
              ? "rounded-control border border-border bg-surface p-2"
              : "rounded-control border border-border bg-surface-muted p-2"
          }
          accessibilityRole="button"
          accessibilityLabel="Delete insight"
        >
          <Ionicons name="trash-outline" size={18} />
        </Pressable>
      </View>

      <View className="mt-2 flex-row justify-between">
        <Text className="text-xs font-sans text-text-subtle">
          {insight.page ? `p. ${insight.page}` : ""}
        </Text>
        <Text className="text-xs font-sans text-text-subtle">{dateLabel}</Text>
      </View>
    </View>
  );

  return (
    <Pressable
      key={insight.id}
      onPress={() =>
        router.push({
          pathname: "/books/[id]/insights/[insightId]/edit",
          params: { id: bookId, insightId: insight.id },
        })
      }
      disabled={!hasHydrated}
      className="rounded-card border border-border bg-surface-muted px-card py-card"
      accessibilityRole="button"
      accessibilityLabel="Edit insight"
    >
      {content}
    </Pressable>
  );
};
