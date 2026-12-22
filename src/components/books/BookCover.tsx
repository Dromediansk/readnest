import { useState } from "react";
import { Text, View } from "react-native";
import { Image } from "expo-image";

import type { Book } from "@/types/book";

type BookCoverProps = {
  book: Pick<Book, "title" | "cover">;
  size: "small" | "medium";
};

const SIZES = {
  small: { width: 48, height: 72 },
  medium: { width: 80, height: 120 },
};

const TILES = [
  { bg: "bg-brand", text: "text-text-inverse" },
  { bg: "bg-info-bg", text: "text-info-text" },
  { bg: "bg-warning-bg", text: "text-warning-text" },
  { bg: "bg-success-bg", text: "text-success-text" },
  { bg: "bg-danger-bg", text: "text-danger-text" },
];

const tileFor = (title: string) => {
  const sum = Array.from(title).reduce((n, c) => n + c.codePointAt(0)!, 0);
  return TILES[sum % TILES.length];
};

/** Decorative: the title is always next to it, so screen readers skip it. */
export const BookCover = ({ book, size }: BookCoverProps) => {
  const [failedCover, setFailedCover] = useState<string>();
  const { title, cover } = book;
  const tile = tileFor(title);

  return (
    <View
      style={SIZES[size]}
      className="overflow-hidden rounded-md border border-border"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {cover && cover !== failedCover ? (
        <Image
          source={cover}
          style={{ flex: 1 }}
          contentFit="cover"
          cachePolicy="disk"
          onError={() => setFailedCover(cover)}
        />
      ) : (
        <View className={`flex-1 justify-center px-0.5 py-1 ${tile.bg}`}>
          <Text
            className={`text-center font-sansSemibold ${tile.text}`}
            style={{ fontSize: size === "small" ? 7.5 : 12 }}
            numberOfLines={5}
          >
            {title}
          </Text>
        </View>
      )}
    </View>
  );
};
