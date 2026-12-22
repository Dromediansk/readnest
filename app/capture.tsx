import { useEffect, useRef, useState } from "react";
import { Alert, BackHandler, Pressable, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

import { BookPicker } from "@/components/books/BookPicker";
import { TypeMode, type CaptureDraft } from "@/components/capture/TypeMode";
import { IconButton } from "@/components/shared/IconButton";
import { parsePage } from "@/components/shared/PageField";
import { useToast } from "@/components/shared/Toast";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { useSettingsStore } from "@/store/settingsStore";
import { themeColors } from "@/utils/colors";
import { MAX_INSIGHT_CONTENT_CHARS } from "@/utils/contants";
import { sortBooksForList } from "@/utils/helpers";

const CaptureForm = () => {
  const { bookId: openedFrom } = useLocalSearchParams<{ bookId?: string }>();
  const { books } = useBooksStore();
  const { addInsight } = useInsightsStore();
  const { typedKind, updateSettings } = useSettingsStore();
  const toast = useToast();

  const [chosenId, setChosenId] = useState(openedFrom);
  const [isPicking, setIsPicking] = useState(false);
  const [draft, setDraft] = useState<CaptureDraft>({
    content: "",
    kind: typedKind,
    page: "",
  });
  const isSaved = useRef(false);

  // Books being read come first, the most recently used one on top.
  const book =
    books.find(({ id }) => id === chosenId) ?? sortBooksForList(books)[0];
  const isBookPickerOpen = isPicking || !book;

  const hasText = draft.content.trim().length > 0;
  const canSave = hasText && draft.content.length <= MAX_INSIGHT_CONTENT_CHARS;

  /** Returns whether the back press was handled here. */
  const handleBack = () => {
    if (isPicking && book) {
      setIsPicking(false);
      return true;
    }
    if (!hasText) return false;

    Alert.alert("Discard this idea?", "It hasn’t been saved yet.", [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: () => router.back() },
    ]);
    return true;
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      handleBack,
    );
    return () => subscription.remove();
  });

  const save = () => {
    if (!canSave || !book || isSaved.current) return;
    isSaved.current = true;

    addInsight(book.id, {
      content: draft.content,
      kind: draft.kind,
      source: "typed",
      page: parsePage(draft.page),
    });
    updateSettings({ typedKind: draft.kind });
    toast.show({ message: "Saved. Comes back tomorrow." });
    router.back();
  };

  return (
    <SafeAreaView className="flex-1 bg-surface-screen">
      <Stack.Screen options={{ gestureEnabled: !hasText }} />
      <View className="flex-row items-center gap-2 border-b border-border bg-surface px-2 py-1">
        <IconButton
          icon="close"
          accessibilityLabel="Close"
          onPress={() => {
            if (!handleBack()) router.back();
          }}
        />
        {isBookPickerOpen ? (
          <Text className="flex-1 text-base font-sansSemibold text-text">
            Which book is it from?
          </Text>
        ) : (
          <>
            <Pressable
              testID="change-book-button"
              onPress={() => setIsPicking(true)}
              accessibilityRole="button"
              accessibilityLabel={`Change book. Saving into ${book.title}`}
              hitSlop={10}
              className="flex-1 flex-row items-center gap-1"
            >
              <Text className="text-base font-sans text-text-muted">Into</Text>
              <Text
                className="shrink text-base font-sansSemibold text-text"
                numberOfLines={1}
              >
                {book.title}
              </Text>
              <Ionicons
                name="chevron-down"
                size={16}
                color={themeColors.text.muted}
              />
            </Pressable>
            <Pressable
              onPress={save}
              disabled={!canSave}
              accessibilityRole="button"
              accessibilityLabel="Save"
              accessibilityState={{ disabled: !canSave }}
              hitSlop={8}
              className={`rounded-control bg-brand px-card py-2 ${canSave ? "" : "opacity-40"}`}
            >
              <Text className="text-base font-sansSemibold text-text-inverse">
                Save
              </Text>
            </Pressable>
          </>
        )}
      </View>

      {isBookPickerOpen ? (
        <BookPicker
          newBookStatus="reading"
          onPick={(id) => {
            setChosenId(id);
            setIsPicking(false);
          }}
        />
      ) : (
        <TypeMode draft={draft} onChange={setDraft} />
      )}
    </SafeAreaView>
  );
};

export const CaptureScreen = () => {
  const areBooksReady = useBooksStore((state) => state.hasHydrated);
  const areIdeasReady = useInsightsStore((state) => state.hasHydrated);
  const areSettingsReady = useSettingsStore((state) => state.hasHydrated);

  // Saving before the library has loaded would overwrite it.
  if (!areBooksReady || !areIdeasReady || !areSettingsReady) {
    return <View className="flex-1 bg-surface-screen" />;
  }
  return <CaptureForm />;
};

export default CaptureScreen;
