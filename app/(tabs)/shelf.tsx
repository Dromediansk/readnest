import { Pressable, SectionList, Text, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { BookCard } from "@/components/BookCard";
import { useBooksStore } from "@/store/booksStore";
import { sortBooksForList } from "@/utils/helpers";
import type { Book, BookStatus } from "@/types/book";
import { BookSectionHeader } from "@/components/BookSectionHeader";
import { themeColors as colors } from "@/utils/colors";

type BookSection = {
  status: BookStatus;
  data: Book[];
};

export const ShelfScreen = () => {
  const { books, hasHydrated } = useBooksStore();
  const sortedBooks = sortBooksForList(books);

  const sections: BookSection[] = (() => {
    const orderedStatuses: BookStatus[] = ["reading", "to-read", "finished"];
    return orderedStatuses
      .map((status) => ({
        status,
        data: sortedBooks.filter((b) => b.status === status),
      }))
      .filter((section) => section.data.length > 0);
  })();

  return (
    <View className="relative flex-1 px-2 bg-surface-screen">
      {!hasHydrated ? (
        <View className="flex-1 items-center justify-center px-2">
          <Text className="text-sm font-sans text-text-muted">
            Loading your shelf…
          </Text>
        </View>
      ) : (
        <SectionList<Book, BookSection>
          sections={sections}
          keyExtractor={(item) => item.id}
          contentContainerClassName="px-2 pb-8"
          stickySectionHeadersEnabled
          ItemSeparatorComponent={() => <View className="h-2" />}
          renderSectionHeader={({ section }) => (
            <BookSectionHeader section={section} />
          )}
          renderItem={({ item }) => <BookCard book={item} />}
          ListEmptyComponent={() => (
            <View className="mt-10 items-center">
              <Text className="text-base font-sansMedium text-text">
                Your reading journey starts here
              </Text>
              <Text className="my-4 mx-6 text-md font-sans text-text-muted text-center">
                Track what you read and capture the ideas that stay with you
                long after.
              </Text>

              <Pressable
                onPress={() => router.push("/add-book")}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Add your first book"
                className="mt-6 self-center rounded-control bg-brand px-card py-2"
              >
                <View className="flex-row items-center gap-2">
                  <Ionicons name="book" size={18} color={colors.text.inverse} />
                  <Text
                    style={{
                      fontSize: 14,
                      fontFamily: "Montserrat_600SemiBold",
                      color: colors.text.inverse,
                    }}
                  >
                    Add your first book
                  </Text>
                </View>
              </Pressable>
            </View>
          )}
        />
      )}
    </View>
  );
};

export default ShelfScreen;
