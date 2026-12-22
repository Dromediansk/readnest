import { useRef, useState } from "react";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { IconButton } from "@/components/shared/IconButton";
import { Message } from "@/components/shared/Message";

import { BookForm, type BookFormHandle } from "@/components/BookForm";
import { useBooksStore } from "@/store/booksStore";
import { themeColors } from "@/utils/colors";

type EditBookScreenParams = {
  id: string;
};

export const EditBookScreen = () => {
  const params = useLocalSearchParams<EditBookScreenParams>();
  const bookId = params.id;

  const formRef = useRef<BookFormHandle>(null);
  const [canSubmit, setCanSubmit] = useState(false);

  const { getBookById, updateBook } = useBooksStore();
  const book = getBookById(bookId);

  if (!bookId || !book) {
    return (
      <Message
        title="Book not found"
        text="The book you’re trying to edit no longer exists."
        actionLabel="Go back"
      />
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: book.title,
          headerRight: ({ tintColor }) => (
            <IconButton
              onPress={() => formRef.current?.submit()}
              disabled={!canSubmit}
              accessibilityRole="button"
              accessibilityLabel="Save changes"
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

      <BookForm
        ref={formRef}
        canFindOnline
        onCanSubmitChange={setCanSubmit}
        initialValues={{
          title: book.title,
          author: book.author,
          genre: book.genre,
          status: book.status,
          description: book.description ?? "",
          createdAt: book.createdAt,
          finishedAt: book.finishedAt ?? undefined,
          cover: book.cover,
          pageCount: book.pageCount,
        }}
        onSubmit={(values) => {
          updateBook(book.id, {
            title: values.title,
            author: values.author || "Unknown",
            genre: values.genre,
            status: values.status,
            description: values.description.trim() || undefined,
            createdAt: values.createdAt,
            finishedAt: values.finishedAt ?? null,
            cover: values.cover,
            pageCount: values.pageCount,
          });
          router.back();
        }}
      />
    </>
  );
};

export default EditBookScreen;
