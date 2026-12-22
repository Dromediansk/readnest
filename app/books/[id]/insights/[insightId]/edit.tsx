import { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";

import {
  InsightForm,
  type InsightDraft,
  type InsightFormHandle,
} from "@/components/InsightForm";
import { parsePage } from "@/components/shared/PageField";
import type { Book } from "@/types/book";
import type { Insight } from "@/types/insight";
import { useBooksStore } from "@/store/booksStore";
import { useInsightsStore } from "@/store/insightsStore";
import { themeColors } from "@/utils/colors";
import { IconButton } from "@/components/shared/IconButton";

type EditInsightParams = {
  id: string;
  insightId: string;
};

type MessageProps = { title: string; text: string };

const Message = ({ title, text }: MessageProps) => (
  <View className="flex-1 items-center justify-center bg-surface px-2">
    <Text className="text-base font-sansMedium text-text">{title}</Text>
    <Text className="mt-2 text-sm font-sans text-text-muted">{text}</Text>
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
);

type EditInsightProps = { book: Book; insight: Insight };

const EditInsight = ({ book, insight }: EditInsightProps) => {
  const { updateInsight, restartReview } = useInsightsStore();
  const formRef = useRef<InsightFormHandle>(null);
  const [canSubmit, setCanSubmit] = useState(false);
  const [draft, setDraft] = useState<InsightDraft>({
    content: insight.content,
    kind: insight.kind,
    page: insight.page?.toString() ?? "",
    note: insight.note ?? "",
    tags: insight.tags.join(", "),
  });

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
              onPress={() => formRef.current?.submit()}
              disabled={!canSubmit}
              accessibilityLabel="Save idea"
              style={{ opacity: canSubmit ? 1 : 0.4 }}
              tintColor={
                canSubmit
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
      <InsightForm
        ref={formRef}
        draft={draft}
        onChange={setDraft}
        onSubmit={save}
        onCanSubmitChange={setCanSubmit}
      />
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
