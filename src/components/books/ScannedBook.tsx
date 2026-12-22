import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";

import { lookupIsbn, type BookResult } from "@/utils/bookLookup";
import { themeColors } from "@/utils/colors";
import { MAX_BOOK_TITLE_CHARS } from "@/utils/contants";
import { BookCover } from "./BookCover";

type ScannedBookProps = {
  isbn: string;
  onAdd: (result: BookResult) => void;
  onCancel: () => void;
};

/** undefined = still looking, null = not found or offline. */
type Lookup = BookResult | null | undefined;

export const ScannedBook = ({ isbn, onAdd, onCancel }: ScannedBookProps) => {
  const [result, setResult] = useState<Lookup>(undefined);
  const [title, setTitle] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    lookupIsbn(isbn, controller.signal)
      .catch(() => null)
      .then((found) => {
        if (!controller.signal.aborted) setResult(found);
      });
    return () => controller.abort();
  }, [isbn]);

  if (result === undefined) {
    return (
      <View className="flex-1 items-center justify-center gap-4">
        <ActivityIndicator color={themeColors.brand.DEFAULT} />
        <Text className="text-base font-sans text-text-muted">
          Looking up the book…
        </Text>
      </View>
    );
  }

  const canAdd = result !== null || title.trim().length > 0;

  return (
    <View className="gap-5 rounded-card border border-border bg-surface p-card">
      {result ? (
        <View className="flex-row gap-4">
          <BookCover book={result} size="medium" />
          <View className="flex-1 justify-center">
            <Text className="text-lg font-sansSemibold text-text">
              {result.title}
            </Text>
            {result.author ? (
              <Text className="mt-1 text-base font-sans text-text-muted">
                {result.author}
              </Text>
            ) : null}
          </View>
        </View>
      ) : (
        <View className="gap-3">
          <Text className="text-base font-sans text-text">
            We couldn’t look up this book. What’s it called?
          </Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            autoFocus
            autoCapitalize="words"
            maxLength={MAX_BOOK_TITLE_CHARS}
            accessibilityLabel="Book title"
            className="rounded-control border border-border bg-surface px-card py-field text-base font-sans text-text"
          />
        </View>
      )}

      <Pressable
        onPress={() => onAdd(result ?? { title, isbn })}
        disabled={!canAdd}
        accessibilityRole="button"
        accessibilityLabel="Add book"
        accessibilityState={{ disabled: !canAdd }}
        className={`rounded-control bg-brand py-button ${canAdd ? "" : "opacity-40"}`}
      >
        <Text className="text-center text-base font-sansSemibold text-text-inverse">
          Add
        </Text>
      </Pressable>
      <Pressable
        onPress={onCancel}
        accessibilityRole="button"
        accessibilityLabel="Not this book"
        hitSlop={10}
      >
        <Text className="text-center text-base font-sansSemibold text-brand">
          Not this book
        </Text>
      </Pressable>
    </View>
  );
};
