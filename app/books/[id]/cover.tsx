import { useEffect } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";

import { BookCover } from "@/components/books/BookCover";
import { useBooksStore } from "@/store/booksStore";
import type { BookResult } from "@/utils/bookLookup";
import { themeColors } from "@/utils/colors";
import { getBookQuery, useBookSearch } from "@/utils/useBookSearch";

export const FindCoverScreen = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getBookById, updateBook } = useBooksStore();
  const book = getBookById(id);
  const query = book ? getBookQuery(book) : "";
  const { state, results, run } = useBookSearch();
  const covers = results.filter((result) => result.cover);

  useEffect(() => run(query), [query, run]);

  const choose = (result: BookResult) => {
    updateBook(id, {
      cover: result.cover,
      pageCount: book?.pageCount ?? result.pageCount,
    });
    router.back();
  };

  if (state === "idle" || state === "searching") {
    return (
      <View className="flex-1 items-center justify-center bg-surface-screen">
        <ActivityIndicator color={themeColors.brand.DEFAULT} />
      </View>
    );
  }

  return (
    <FlatList
      data={covers}
      numColumns={3}
      keyExtractor={(result, index) => `${index}-${result.cover}`}
      className="flex-1 bg-surface-screen"
      contentContainerClassName="p-4"
      renderItem={({ item }) => (
        <Pressable
          onPress={() => choose(item)}
          accessibilityRole="button"
          accessibilityLabel={`Use the cover of ${item.title}${item.author ? ` by ${item.author}` : ""}`}
          className="w-1/3 items-center p-2"
        >
          <BookCover book={item} size="medium" />
          <Text
            className="mt-2 text-center text-xs font-sans text-text-muted"
            numberOfLines={2}
          >
            {item.title}
          </Text>
        </Pressable>
      )}
      ListEmptyComponent={
        <Text className="mt-10 text-center text-base font-sans text-text-muted">
          {state === "failed"
            ? "We couldn’t search online. Please try again later."
            : "No covers found for this book."}
        </Text>
      }
    />
  );
};

export default FindCoverScreen;
