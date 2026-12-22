import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";

import { InsightForm, type InsightDraft } from "@/components/InsightForm";
import { Message } from "@/components/shared/Message";
import { parsePage } from "@/components/shared/PageField";
import type { Book } from "@/types/book";
import type { Insight } from "@/types/insight";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { themeColors } from "@/utils/colors";
import { canSaveIdea } from "@/utils/helpers";
import { IconButton } from "@/components/shared/IconButton";

type EditInsightParams = {
  id: string;
  insightId: string;
};

type EditInsightProps = { book: Book; insight: Insight };

const EditInsight = ({ book, insight }: EditInsightProps) => {
  const { updateInsight, restartReview } = useInsightsStore();
  const [draft, setDraft] = useState<InsightDraft>({
    content: insight.content,
    kind: insight.kind,
    page: insight.page?.toString() ?? "",
    note: insight.note ?? "",
    tags: insight.tags.join(", "),
  });

  const canSave = canSaveIdea(draft.content);

  const save = () => {
    updateInsight(book.id, insight.id, {
      content: draft.content,
      kind: draft.kind,
      page: parsePage(draft.page) ?? null,
      note: draft.note.trim() || null,
      tags: draft.tags,
    });
    router.back();
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: book.title,
          headerRight: ({ tintColor }) => (
            <IconButton
              testID="insight-save-button"
              onPress={save}
              disabled={!canSave}
              accessibilityLabel="Save idea"
              style={{ opacity: canSave ? 1 : 0.4 }}
              tintColor={
                canSave
                  ? (tintColor ?? themeColors.text.DEFAULT)
                  : themeColors.text.muted
              }
              icon="checkmark"
            />
          ),
        }}
      />
      {insight.review?.dueAt === null ? (
        <View className="flex-row items-center justify-between gap-3 border-b border-border bg-surface px-card py-field">
          <Text className="flex-1 text-sm font-sans text-text-muted">
            You let this one go, so it no longer comes back.
          </Text>
          <Pressable
            onPress={() => restartReview(insight.id)}
            accessibilityRole="button"
            accessibilityLabel="Bring back for review"
            hitSlop={10}
          >
            <Text className="text-sm font-sansSemibold text-brand">
              Bring back
            </Text>
          </Pressable>
        </View>
      ) : null}
      <InsightForm draft={draft} onChange={setDraft} />
    </>
  );
};

export const EditInsightModal = () => {
  const { id: bookId, insightId } = useLocalSearchParams<EditInsightParams>();
  const { hasHydrated: areBooksReady, getBookById } = useBooksStore();
  const { hasHydrated: areIdeasReady, insights } = useInsightsStore();

  if (!areBooksReady || !areIdeasReady) {
    return (
      <Message
        title="Loading your library…"
        text="Please wait a moment and try again."
      />
    );
  }

  const book = getBookById(bookId);
  if (!book) {
    return (
      <Message
        title="Book not found"
        text="The book you’re looking for no longer exists."
      />
    );
  }

  const insight = insights.find(
    (value) => value.id === insightId && value.bookId === bookId,
  );
  if (!insight) {
    return (
      <Message
        title="Idea not found"
        text="The idea you’re looking for no longer exists."
      />
    );
  }

  return <EditInsight book={book} insight={insight} />;
};

export default EditInsightModal;
