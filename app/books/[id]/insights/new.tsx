import { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { IconButton } from "@/components/shared/IconButton";

import { InsightForm, type InsightFormHandle } from "@/components/InsightForm";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { themeColors } from "@/utils/colors";
import { useToast } from "@/components/shared/Toast";
import {
  buildInsightTagCounts,
  normalizeTags,
  pickBestCommonTag,
} from "@/utils/tags";

type NewInsightParams = {
  id: string;
};

export const NewInsightModal = () => {
  const params = useLocalSearchParams<NewInsightParams>();
  const bookId = params.id;

  const { hasHydrated, getBookById } = useBooksStore();
  const { insights, addInsight } = useInsightsStore();
  const toast = useToast();

  const book = bookId ? getBookById(bookId) : undefined;

  const [draftContent, setDraftContent] = useState("");
  const [draftTags, setDraftTags] = useState("");

  const formRef = useRef<InsightFormHandle>(null);
  const [canSubmit, setCanSubmit] = useState(false);

  const submitInsight = () => {
    if (!hasHydrated) return;

    const candidateTags = normalizeTags(draftTags);
    const best = (() => {
      if (candidateTags.length === 0) return null;
      const counts = buildInsightTagCounts(insights);
      return pickBestCommonTag(candidateTags, counts);
    })();

    addInsight(bookId, { content: draftContent, tags: draftTags });
    router.back();

    if (best) {
      const labelCount = best.count;
      const message =
        labelCount === 1
          ? `There is 1 insight that matches tag "${best.tag}". \nCheck it out?`
          : `There are ${labelCount} insights that match tag "${best.tag}". \nCheck them out?`;

      requestAnimationFrame(() => {
        toast.show({
          message,
          onAction: () =>
            router.push({ pathname: "/insights", params: { tag: best.tag } }),
          durationMs: 6500,
        });
      });
    }
  };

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

  if (!hasHydrated) {
    return (
      <View className="flex-1 bg-surface py-2">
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

  return (
    <>
      <Stack.Screen
        options={{
          title: book.title,
          headerRight: ({ tintColor }) => (
            <IconButton
              testID="insight-save-button"
              onPress={() => formRef.current?.submit()}
              disabled={!canSubmit}
              accessibilityLabel="Save insight"
              icon="checkmark"
              tintColor={
                canSubmit
                  ? (tintColor ?? themeColors.text.DEFAULT)
                  : themeColors.text.muted
              }
              style={{ opacity: canSubmit ? 1 : 0.4 }}
            />
          ),
        }}
      />
      <InsightForm
        ref={formRef}
        insightMode="add"
        isReady={hasHydrated}
        draftContent={draftContent}
        setDraftContent={setDraftContent}
        draftTags={draftTags}
        setDraftTags={setDraftTags}
        submitInsight={submitInsight}
        onCanSubmitChange={setCanSubmit}
      />
    </>
  );
};

export default NewInsightModal;
