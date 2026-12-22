import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, SectionList, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import type { BookStatus } from "@/types/book";
import { useBooksStore } from "@/store/booksStore";
import {
  createBook,
  findInLibrary,
  searchBooks,
  searchLibrary,
  type BookResult,
} from "@/utils/bookLookup";
import { themeColors } from "@/utils/colors";
import { MAX_BOOK_TITLE_CHARS } from "@/utils/contants";
import { getKnownAuthor, sortBooksForList } from "@/utils/helpers";
import { BarcodeScanner } from "./BarcodeScanner";
import { BookRow } from "./BookRow";
import { ScannedBook } from "./ScannedBook";

const SEARCH_DELAY_MS = 400;
const MIN_SEARCH_CHARS = 3;

type BookPickerProps = {
  newBookStatus: BookStatus;
  onPick: (bookId: string) => void;
  onManual?: () => void;
};

type OnlineSearch = {
  state: "idle" | "searching" | "done" | "failed";
  results: BookResult[];
};

type Row = {
  key: string;
  title: string;
  author?: string;
  cover?: string;
  onPress: () => void;
};

const NO_SEARCH: OnlineSearch = { state: "idle", results: [] };

export const BookPicker = ({
  newBookStatus,
  onPick,
  onManual,
}: BookPickerProps) => {
  const { books, addBook } = useBooksStore();
  const [query, setQuery] = useState("");
  const [online, setOnline] = useState(NO_SEARCH);
  const [scan, setScan] = useState<"off" | "camera" | { isbn: string }>("off");

  const pending = useRef<{ controller: AbortController; timer: number }>(null);
  const isPicked = useRef(false);

  const cancelSearch = () => {
    pending.current?.controller.abort();
    clearTimeout(pending.current?.timer);
  };
  useEffect(() => cancelSearch, []);

  const handleQuery = (text: string) => {
    setQuery(text);
    cancelSearch();
    if (text.trim().length < MIN_SEARCH_CHARS) {
      setOnline(NO_SEARCH);
      return;
    }

    const controller = new AbortController();
    const finish = (search: OnlineSearch) => {
      if (!controller.signal.aborted) setOnline(search);
    };
    setOnline(({ results }) => ({ state: "searching", results }));
    const timer = setTimeout(() => {
      searchBooks(text, { signal: controller.signal }).then(
        (results) => finish({ state: "done", results }),
        () => finish({ state: "failed", results: [] }),
      );
    }, SEARCH_DELAY_MS) as unknown as number;
    pending.current = { controller, timer };
  };

  const pick = (bookId: string) => {
    if (isPicked.current) return;
    isPicked.current = true;
    onPick(bookId);
  };

  const pickResult = (result: BookResult) => {
    if (isPicked.current) return;
    const existing = findInLibrary(books, result);
    if (existing) {
      pick(existing.id);
      return;
    }
    const book = createBook(result, newBookStatus);
    addBook(book);
    pick(book.id);
  };

  const handleBarcode = (isbn: string) => {
    const existing = books.find((book) => book.isbn === isbn);
    if (existing) pick(existing.id);
    else setScan({ isbn });
  };

  const sortedBooks = useMemo(() => sortBooksForList(books), [books]);
  const sections = useMemo(() => {
    const library: Row[] = searchLibrary(sortedBooks, query).map((book) => ({
      key: book.id,
      title: book.title,
      author: getKnownAuthor(book),
      cover: book.cover,
      onPress: () => pick(book.id),
    }));
    const found: Row[] = online.results.map((result, index) => ({
      key: `online-${index}`,
      title: result.title,
      author: result.author,
      cover: result.cover,
      onPress: () => pickResult(result),
    }));
    return [
      { title: "Your books", data: library },
      { title: "Found online", data: found },
    ].filter((section) => section.data.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortedBooks, query, online.results]);

  if (scan === "camera") {
    return (
      <View className="flex-1 bg-surface-screen p-4">
        <BarcodeScanner onScan={handleBarcode} onClose={() => setScan("off")} />
      </View>
    );
  }

  if (scan !== "off") {
    return (
      <View className="flex-1 bg-surface-screen p-4">
        <ScannedBook
          isbn={scan.isbn}
          onAdd={pickResult}
          onCancel={() => setScan("off")}
        />
      </View>
    );
  }

  const newTitle = query.trim();

  return (
    <View className="flex-1 bg-surface-screen px-4 pt-4">
      <View className="flex-row items-center rounded-control border border-border bg-surface px-card">
        <Ionicons name="search" size={20} color={themeColors.text.muted} />
        <TextInput
          testID="book-search-input"
          value={query}
          onChangeText={handleQuery}
          autoFocus
          autoCorrect={false}
          maxLength={MAX_BOOK_TITLE_CHARS}
          placeholder="Title or author"
          placeholderTextColor={themeColors.text.placeholder}
          accessibilityLabel="Book title or author"
          className="ml-2 flex-1 py-field text-base font-sans text-text"
        />
      </View>

      <Pressable
        onPress={() => setScan("camera")}
        accessibilityRole="button"
        accessibilityLabel="Scan barcode"
        className="mt-3 flex-row items-center justify-center gap-2 rounded-control bg-brand py-field"
      >
        <Ionicons
          name="barcode-outline"
          size={20}
          color={themeColors.text.inverse}
        />
        <Text className="text-base font-sansSemibold text-text-inverse">
          Scan barcode
        </Text>
      </Pressable>

      {newTitle ? (
        <Pressable
          onPress={() => pickResult({ title: newTitle })}
          accessibilityRole="button"
          accessibilityLabel={`Add “${newTitle}” as a new book`}
          className="mt-3 flex-row items-center gap-2 rounded-control border border-brand bg-brand-subtle px-card py-field"
        >
          <Ionicons name="add" size={20} color={themeColors.brand.DEFAULT} />
          <Text
            className="flex-1 text-base font-sansSemibold text-brand"
            numberOfLines={1}
          >
            Add “{newTitle}”
          </Text>
        </Pressable>
      ) : null}

      <SectionList<Row, { title: string; data: Row[] }>
        sections={sections}
        keyExtractor={(row) => row.key}
        keyboardShouldPersistTaps="handled"
        stickySectionHeadersEnabled={false}
        contentContainerClassName="pb-8"
        ItemSeparatorComponent={() => <View className="h-2" />}
        renderSectionHeader={({ section }) => (
          <Text className="pb-2 pt-5 text-sm font-sansSemibold text-text-muted">
            {section.title}
          </Text>
        )}
        renderItem={({ item: { key, ...row } }) => <BookRow {...row} />}
        ListFooterComponent={
          <View className="items-center gap-5 pt-5">
            {online.state === "searching" ? (
              <Text className="text-sm font-sans text-text-muted">
                Searching online…
              </Text>
            ) : null}
            {online.state === "failed" ? (
              <Text className="text-center text-sm font-sans text-text-muted">
                We couldn’t search online. You can still add the title as it is.
              </Text>
            ) : null}
            {onManual ? (
              <Pressable
                onPress={onManual}
                accessibilityRole="button"
                accessibilityLabel="Enter details by hand"
                hitSlop={10}
              >
                <Text className="text-sm font-sansSemibold text-brand">
                  Enter details by hand
                </Text>
              </Pressable>
            ) : null}
          </View>
        }
      />
    </View>
  );
};
