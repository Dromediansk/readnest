import { useState } from "react";
import { Keyboard, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { buildSearchQuery, type BookResult } from "@/utils/bookLookup";
import { themeColors } from "@/utils/colors";
import { getBookQuery, useBookSearch } from "@/utils/useBookSearch";
import { BookRow } from "./BookRow";

type FindOnlineProps = {
  title: string;
  author: string;
  onPick: (result: BookResult) => void;
};

const MESSAGES: Partial<
  Record<ReturnType<typeof useBookSearch>["state"], string>
> = {
  searching: "Searching online…",
  failed: "We couldn’t search online. You can still edit the details by hand.",
};

/** Searches only when tapped, so a saved book's title isn't sent unasked. */
export const FindOnline = ({ title, author, onPick }: FindOnlineProps) => {
  const { state, results, run } = useBookSearch();
  const [isPicked, setIsPicked] = useState(false);

  const query = getBookQuery({ title, author });
  const canSearch =
    title.trim().length > 0 && buildSearchQuery(query, true) !== null;

  const find = () => {
    Keyboard.dismiss();
    setIsPicked(false);
    run(query);
  };

  const pick = (result: BookResult) => {
    setIsPicked(true);
    onPick(result);
  };

  const shown = isPicked ? [] : results;
  const message = isPicked
    ? "Details filled in. Save to keep them."
    : state === "done" && results.length === 0
      ? "No books found. Try changing the title or author."
      : MESSAGES[state];

  return (
    <View className="mb-5 gap-2">
      <Pressable
        onPress={find}
        disabled={!canSearch}
        accessibilityRole="button"
        accessibilityLabel="Find online"
        accessibilityHint="Searches for this title and author to fill in the book’s details"
        accessibilityState={{ disabled: !canSearch }}
        className={`flex-row items-center justify-center gap-2 rounded-control border border-brand bg-brand-subtle py-field ${canSearch ? "" : "opacity-40"}`}
      >
        <Ionicons name="search" size={20} color={themeColors.brand.DEFAULT} />
        <Text className="text-base font-sansSemibold text-brand">
          Find online
        </Text>
      </Pressable>

      {message ? (
        <Text
          accessibilityLiveRegion="polite"
          className="text-center text-sm font-sans text-text-muted"
        >
          {message}
        </Text>
      ) : null}

      {shown.map((result, index) => (
        <BookRow
          key={index}
          title={result.title}
          author={result.author}
          cover={result.cover}
          onPress={() => pick(result)}
        />
      ))}
    </View>
  );
};
