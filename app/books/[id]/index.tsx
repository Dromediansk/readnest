import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useActionSheet } from "@expo/react-native-action-sheet";

import { BookCover } from "@/components/books/BookCover";
import { StatusBadge } from "@/components/StatusBadge";
import { useBooksStore } from "@/store/booksStore";
import { InsightsSection } from "@/components/InsightsSection";
import { AboutBookModal } from "@/components/AboutBookModal";
import { getBookDateLabelByPriority, getKnownAuthor } from "@/utils/helpers";
import { BOOK_STATUSES } from "@/utils/contants";
import type { BookStatus } from "@/types/book";
import { themeColors } from "@/utils/colors";
import { HeaderTitle } from "@/components/shared/HeaderTitle";
import { IconButton } from "@/components/shared/IconButton";

type BookDetailScreenParams = {
  id: string;
};

export const BookDetailScreen = () => {
  const params = useLocalSearchParams<BookDetailScreenParams>();
  const bookId = params.id;

  const [isAboutOpen, setIsAboutOpen] = useState(false);

  const openAbout = () => setIsAboutOpen(true);

  const { showActionSheetWithOptions } = useActionSheet();

  const { getBookById, hasHydrated, removeBook, updateBook } = useBooksStore();
  const book = getBookById(bookId);

  if (!bookId || !book) {
    return (
      <View className="flex-1 bg-surface py-2">
        <View className="flex-1 items-center justify-center px-2">
          <Text className="text-base font-sansMedium text-text">
            Book not found
          </Text>
          <Text className="mt-2 text-sm font-sans text-text-muted">
            The book you’re looking for no longer exists.
          </Text>
          <Pressable
            onPress={() => router.back()}
            className="mt-6 rounded-control bg-brand px-card py-button"
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Text className="text-center text-base font-sansSemibold text-text-inverse">
              Go back
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const { id, title, genre, status, description } = book;

  const cycleStatus = () => {
    const currentIndex = BOOK_STATUSES.indexOf(status);
    const nextStatus = BOOK_STATUSES[
      (currentIndex + 1) % BOOK_STATUSES.length
    ] as BookStatus;
    const finishedAt =
      nextStatus === "finished" ? new Date().toISOString() : null;
    updateBook(id, { status: nextStatus, finishedAt });
  };

  const dateLabel = getBookDateLabelByPriority(book);
  const knownAuthor = getKnownAuthor(book);

  return (
    <View className="flex-1 bg-surface-muted ">
      <Stack.Screen
        options={{
          headerTitle: () => (
            <HeaderTitle
              title={title}
              onPress={openAbout}
              accessibilityLabel="Open about book"
            />
          ),
          headerRight: ({ tintColor }) => (
            <IconButton
              testID="book-menu-button"
              icon="ellipsis-vertical"
              accessibilityLabel="Open book menu"
              tintColor={tintColor}
              onPress={() => {
                showActionSheetWithOptions(
                  {
                    options: ["Edit", "Find cover", "Delete", "Cancel"],
                    cancelButtonIndex: 3,
                    destructiveButtonIndex: 2,
                    title: "Book options",
                  },
                  (selectedIndex) => {
                    if (selectedIndex === 0) {
                      router.push({
                        pathname: "/books/[id]/edit",
                        params: { id },
                      });
                      return;
                    }

                    if (selectedIndex === 1) {
                      router.push({
                        pathname: "/books/[id]/cover",
                        params: { id },
                      });
                      return;
                    }

                    if (selectedIndex === 2) {
                      Alert.alert(
                        "Delete book?",
                        "This action can’t be undone.",
                        [
                          { text: "Cancel", style: "cancel" },
                          {
                            text: "Delete",
                            style: "destructive",
                            onPress: () => {
                              removeBook(id);
                              router.dismissTo("/shelf");
                            },
                          },
                        ],
                      );
                    }
                  },
                );
              }}
            />
          ),
        }}
      />

      <View className="flex-1">
        <View className="border border-border bg-brand-subtle px-card py-card">
          <View className="flex-row items-start justify-between gap-3">
            <BookCover book={book} size="medium" />
            <View className="flex-1">
              {knownAuthor ? (
                <Text className="mt-2 text-lg font-sans text-text-muted">
                  Book by {knownAuthor}
                </Text>
              ) : null}
            </View>

            <View className="flex-row items-center gap-2 mt-2">
              <StatusBadge status={status} onPress={cycleStatus} />

              <IconButton
                onPress={openAbout}
                accessibilityLabel="About the book"
                icon="information-circle-outline"
                iconSize={22}
              />
            </View>
          </View>

          <View className="mt-2 flex-row items-center justify-between gap-3">
            {genre === "Unknown" ? null : (
              <View className="rounded-full border border-brand bg-surface px-card">
                <Text className="text-sm font-sansSemibold text-text py-2">
                  Genre: {genre}
                </Text>
              </View>
            )}

            <View className="flex-1 items-end">
              <Text className="text-sm font-sans text-text-muted">
                {dateLabel.label} {dateLabel.value}
              </Text>
            </View>
          </View>
        </View>

        <AboutBookModal
          visible={isAboutOpen}
          onClose={() => setIsAboutOpen(false)}
          title={title}
          author={knownAuthor}
          description={description}
        />

        <InsightsSection book={book} />

        <View className="absolute bottom-4 left-0 right-4">
          {book.insightIds.length > 0 && (
            <IconButton
              testID="add-insight-fab"
              onPress={() =>
                router.push({
                  pathname: "/capture",
                  params: { bookId: id },
                })
              }
              disabled={!hasHydrated}
              accessibilityLabel="Add an idea"
              icon="bulb"
              iconSize={28}
              tintColor={themeColors.text.inverse}
              className={
                hasHydrated
                  ? "absolute bottom-6 right-6 rounded-full bg-brand p-3"
                  : "absolute bottom-6 right-6 rounded-full bg-surface-muted p-3"
              }
            />
          )}
        </View>
      </View>
    </View>
  );
};

export default BookDetailScreen;
