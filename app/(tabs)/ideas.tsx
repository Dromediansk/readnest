import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import {
  Pressable,
  SectionList,
  Text,
  TextInput,
  View,
  type TextInputInstance,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";

import { Insight } from "@/components/Insight";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { themeColors } from "@/utils/colors";
import { getKnownAuthor } from "@/utils/helpers";
import type { Book } from "@/types/book";
import type { Insight as InsightType } from "@/types/insight";
import { SafeAreaView } from "react-native-safe-area-context";

const normalize = (value: string) => value.trim().toLowerCase();

type InsightsSection = {
  bookId: string;
  data: InsightType[];
};

type InsightsHeaderProps = {
  query: string;
  setQuery: (value: string) => void;
  hasActiveFilters: boolean;
  clearFilters: () => void;
  totalInsights: number;
  filteredInsights: number;
};

const InsightsHeader = ({
  query,
  setQuery,
  hasActiveFilters,
  clearFilters,
  totalInsights,
  filteredInsights,
}: InsightsHeaderProps) => {
  const inputRef = useRef<TextInputInstance>(null);

  const handleClear = () => {
    clearFilters();
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <View>
      <View className="rounded-control border border-border bg-surface px-card">
        <View className="flex-row items-center">
          <Ionicons
            name="search"
            size={20}
            color={themeColors.text.muted}
            style={{ marginRight: 8 }}
          />
          <TextInput
            testID="insights-search-input"
            ref={inputRef}
            value={query}
            onChangeText={setQuery}
            accessibilityLabel="Search your ideas"
            placeholder="Search your ideas"
            placeholderTextColor={themeColors.text.placeholder}
            className="flex-1 py-field text-base font-sans text-text"
            autoCapitalize="none"
            autoCorrect={false}
          />

          {hasActiveFilters ? (
            <Pressable
              onPress={handleClear}
              hitSlop={10}
              className="ml-2"
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <Ionicons
                name="close-circle"
                size={20}
                color={themeColors.text.muted}
              />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View className="mt-6 flex-row items-center justify-between">
        <Text className="text-base font-sansSemibold text-brand">
          {hasActiveFilters
            ? `${filteredInsights} result${filteredInsights === 1 ? "" : "s"}`
            : `${totalInsights} idea${totalInsights === 1 ? "" : "s"} in total`}
        </Text>
      </View>
    </View>
  );
};

export const IdeasTabScreen = () => {
  const { tag } = useLocalSearchParams<{ tag?: string | string[] }>();
  const { books, hasHydrated: booksHydrated } = useBooksStore();
  const { insights, hasHydrated: insightsHydrated } = useInsightsStore();

  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  const tagParam = useMemo(() => {
    if (!tag) return "";
    return Array.isArray(tag) ? (tag[0] ?? "") : tag;
  }, [tag]);

  // Seed the search box from a navigation param (e.g. tapping a tag on another
  // screen), then clear the param so re-navigating with the same tag re-applies
  // it. This is a one-shot sync from the router, an external system.
  useEffect(() => {
    const next = tagParam.trim();
    if (!next) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQuery(next);
    router.setParams({ tag: undefined });
  }, [tagParam]);

  const filteredInsights = useMemo(() => {
    const normalizedQuery = normalize(deferredQuery);

    return insights.filter((insight) => {
      const passesQuery = (() => {
        if (!normalizedQuery) return true;

        const content = normalize(insight.content ?? "");
        if (content.includes(normalizedQuery)) return true;

        if (normalize(insight.note ?? "").includes(normalizedQuery))
          return true;

        const tags = insight.tags ?? [];
        return tags.some((tag) => normalize(tag).includes(normalizedQuery));
      })();

      return passesQuery;
    });
  }, [deferredQuery, insights]);

  const clearFilters = () => {
    setQuery("");
  };

  const bookById = useMemo(() => {
    const map = new Map<string, Book>();
    for (const book of books) map.set(book.id, book);
    return map;
  }, [books]);

  const sections: InsightsSection[] = useMemo(() => {
    if (filteredInsights.length === 0) return [];

    const grouped = new Map<string, InsightType[]>();
    const order: string[] = [];

    // Preserve the insight ordering (and resulting section ordering)
    // from the filtered list.
    for (const insight of filteredInsights) {
      if (!grouped.has(insight.bookId)) {
        grouped.set(insight.bookId, []);
        order.push(insight.bookId);
      }

      grouped.get(insight.bookId)!.push(insight);
    }

    return order
      .map((bookId) => ({ bookId, data: grouped.get(bookId)! }))
      .filter((section) => section.data.length > 0);
  }, [filteredInsights]);

  if (!booksHydrated || !insightsHydrated) {
    return (
      <View className="flex-1 items-center justify-center px-screen">
        <Text className="text-sm font-sans text-text-muted">
          Loading your ideas…
        </Text>
      </View>
    );
  }

  const hasAnyInsights = insights.length > 0;
  const hasActiveFilters = query.trim().length > 0;

  return (
    <SafeAreaView
      edges={["top"]}
      className="flex-1 bg-surface-screen py-screen"
    >
      <View className="px-4 pb-4">
        <InsightsHeader
          query={query}
          setQuery={setQuery}
          hasActiveFilters={hasActiveFilters}
          clearFilters={clearFilters}
          totalInsights={insights.length}
          filteredInsights={filteredInsights.length}
        />
      </View>

      <SectionList<InsightType, InsightsSection>
        sections={sections}
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="px-4 pb-8"
        stickySectionHeadersEnabled
        ItemSeparatorComponent={() => <View className="h-3" />}
        renderSectionHeader={({ section }) => {
          const book = bookById.get(section.bookId);

          return (
            <View className="pb-2">
              <View className="rounded-card border border-border bg-surface px-card py-3">
                <View className="flex-row items-start justify-between gap-3">
                  <View className="flex-1">
                    <Text
                      className="text-base font-sansSemibold text-text"
                      numberOfLines={1}
                    >
                      {book?.title ?? "Unknown book"}
                    </Text>
                    {book && getKnownAuthor(book) ? (
                      <Text
                        className="mt-0.5 text-sm font-sans text-text-muted"
                        numberOfLines={1}
                      >
                        {getKnownAuthor(book)}
                      </Text>
                    ) : null}
                  </View>

                  <View className="rounded-full bg-brand-subtle px-3 py-1">
                    <Text className="text-xs font-sansSemibold text-brand">
                      {section.data.length} idea
                      {section.data.length === 1 ? "" : "s"}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          );
        }}
        renderItem={({ item }) => (
          <View className="px-4">
            <Insight bookId={item.bookId} insight={item} />
          </View>
        )}
        ListEmptyComponent={() => {
          if (!hasAnyInsights) {
            return (
              <View className="mt-3 rounded-card border border-border bg-surface px-card py-card">
                <Text className="text-sm font-sans text-text-muted">
                  No ideas yet.
                </Text>
                <Text className="mt-1 text-sm font-sans text-text-subtle">
                  Tap ＋ to save an idea from a book.
                </Text>
              </View>
            );
          }

          if (hasActiveFilters) {
            return (
              <View className="mt-3 rounded-card border border-border bg-surface px-card py-card">
                <Text className="text-sm font-sans text-text-muted">
                  No ideas match your search.
                </Text>
                <Pressable
                  onPress={clearFilters}
                  className="mt-4 self-center"
                  accessibilityRole="button"
                  accessibilityLabel="Clear filters"
                  hitSlop={10}
                >
                  <Text className="text-sm font-sansSemibold text-brand">
                    Clear filters
                  </Text>
                </Pressable>
              </View>
            );
          }

          return <View className="h-3" />;
        }}
      />
    </SafeAreaView>
  );
};

export default IdeasTabScreen;
