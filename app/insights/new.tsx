import { useEffect, useMemo, useRef, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { router, Stack } from "expo-router";
import { Picker } from "@react-native-picker/picker";

import { InsightForm, type InsightFormHandle } from "@/components/InsightForm";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { themeColors } from "@/utils/colors";
import { sortBooksForList } from "@/utils/helpers";
import { Book } from "@/types/book";
import { IconButton } from "@/components/shared/IconButton";
import { useToast } from "@/components/shared/Toast";
import {
  buildInsightTagCounts,
  normalizeTags,
  pickBestCommonTag,
} from "@/utils/tags";

const IOS_PICKER_HEIGHT = 140;
const IOS_PICKER_Y_OFFSET = 24;

type BookPickerProps = {
  effectiveSelectedBookId: string;
  setSelectedBookId: (value: string | undefined) => void;
  sortedBooks: Book[];
};

const BookPicker = ({
  effectiveSelectedBookId,
  setSelectedBookId,
  sortedBooks,
}: BookPickerProps) => {
  return (
    <View>
      <Text className="text-sm font-sansSemibold text-brand">Book</Text>
      <View
        testID="book-picker"
        className="mt-4 mb-4 overflow-hidden rounded-control border border-border bg-surface"
        style={
          Platform.OS === "ios" ? { height: IOS_PICKER_HEIGHT } : undefined
        }
      >
        <Picker
          selectedValue={effectiveSelectedBookId}
          onValueChange={(value) =>
            setSelectedBookId(typeof value === "string" ? value : undefined)
          }
          dropdownIconColor={
            Platform.OS === "android" ? themeColors.text.DEFAULT : undefined
          }
          style={
            Platform.OS === "ios"
              ? {
                  height: IOS_PICKER_HEIGHT + IOS_PICKER_Y_OFFSET * 2,
                  transform: [{ translateY: -IOS_PICKER_Y_OFFSET }],
                }
              : {
                  color: themeColors.text.DEFAULT,
                }
          }
        >
          {sortedBooks.map((book) => (
            <Picker.Item key={book.id} label={book.title} value={book.id} />
          ))}
        </Picker>
      </View>
    </View>
  );
};

export const NewInsightModal = () => {
  const { books, hasHydrated } = useBooksStore();
  const { insights, addInsight } = useInsightsStore();
  const toast = useToast();

  const formRef = useRef<InsightFormHandle>(null);
  const [canSubmit, setCanSubmit] = useState(false);

  const sortedBooks = useMemo(() => sortBooksForList(books), [books]);
  const defaultBookId = useMemo(() => {
    const firstReading = sortedBooks.find((b) => b.status === "reading");
    return firstReading?.id ?? sortedBooks[0]?.id;
  }, [sortedBooks]);

  const [selectedBookId, setSelectedBookId] = useState<string | undefined>(
    undefined,
  );

  useEffect(() => {
    if (!hasHydrated || selectedBookId || !defaultBookId) return;
    setSelectedBookId(defaultBookId);
  }, [hasHydrated, selectedBookId, defaultBookId]);

  const [draftContent, setDraftContent] = useState("");
  const [draftTags, setDraftTags] = useState("");

  const effectiveSelectedBookId = selectedBookId ?? defaultBookId;

  const isFormReady = useMemo(() => {
    return (
      hasHydrated &&
      !!effectiveSelectedBookId &&
      sortedBooks.some((b) => b.id === effectiveSelectedBookId)
    );
  }, [effectiveSelectedBookId, hasHydrated, sortedBooks]);

  if (!hasHydrated) {
    return (
      <View className="flex-1 bg-surface py-2">
        <Stack.Screen options={{ title: "New Insight" }} />
        <View className="flex-1 items-center justify-center px-2">
          <Text className="text-base font-sansMedium text-text">
            Loading your library…
          </Text>
          <Text className="mt-2 text-sm font-sans text-text-muted">
            Please wait a moment and try again.
          </Text>
          <Pressable
            onPress={() => router.back()}
            className="mt-6 rounded-control bg-brand px-card py-button"
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Text className="text-center text-base font-sansSemibold text-text-inverse">
              Close
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (sortedBooks.length === 0) {
    return (
      <View className="flex-1 bg-surface py-2">
        <Stack.Screen options={{ title: "New Insight" }} />
        <View className="flex-1 items-center justify-center px-2">
          <Text className="text-base font-sansMedium text-text">No books</Text>
          <Text className="mt-2 text-sm font-sans text-text-muted">
            Add a book first to attach an insight.
          </Text>
          <Pressable
            onPress={() => router.back()}
            className="mt-6 rounded-control bg-brand px-card py-button"
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Text className="text-center text-base font-sansSemibold text-text-inverse">
              Close
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const submitInsight = () => {
    if (!isFormReady || !effectiveSelectedBookId) return;

    const candidateTags = normalizeTags(draftTags);
    const best = (() => {
      if (candidateTags.length === 0) return null;
      const counts = buildInsightTagCounts(insights);
      return pickBestCommonTag(candidateTags, counts);
    })();

    addInsight(effectiveSelectedBookId, {
      content: draftContent,
      tags: draftTags,
    });
    router.back();

    if (best) {
      const labelCount = best.count;
      requestAnimationFrame(() => {
        toast.show({
          message: `Nice — I found ${labelCount} insight${labelCount === 1 ? "" : "s"} that match "${best.tag}". Want to check them out?`,
          onAction: () =>
            router.push({ pathname: "/insights", params: { tag: best.tag } }),
          durationMs: 6500,
        });
      });
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: "New Insight",
          headerRight: ({ tintColor }) => (
            <IconButton
              onPress={() => formRef.current?.submit()}
              disabled={!canSubmit}
              accessibilityLabel="Save insight"
              style={{ opacity: canSubmit ? 1 : 0.4 }}
              icon="checkmark"
              tintColor={
                canSubmit
                  ? (tintColor ?? themeColors.text.DEFAULT)
                  : themeColors.text.muted
              }
            />
          ),
        }}
      />
      <InsightForm
        ref={formRef}
        insightMode="add"
        isReady={isFormReady}
        draftContent={draftContent}
        setDraftContent={setDraftContent}
        draftTags={draftTags}
        setDraftTags={setDraftTags}
        submitInsight={submitInsight}
        onCanSubmitChange={setCanSubmit}
        bookPicker={
          <BookPicker
            effectiveSelectedBookId={effectiveSelectedBookId}
            setSelectedBookId={setSelectedBookId}
            sortedBooks={sortedBooks}
          />
        }
      />
    </>
  );
};

export default NewInsightModal;
