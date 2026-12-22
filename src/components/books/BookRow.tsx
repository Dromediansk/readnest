import { Pressable, Text, View } from "react-native";

import { BookCover } from "./BookCover";

type BookRowProps = {
  title: string;
  author?: string;
  cover?: string;
  onPress: () => void;
};

export const BookRow = ({ title, author, cover, onPress }: BookRowProps) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={author ? `${title} by ${author}` : title}
    className="flex-row items-center gap-3 rounded-card border border-border bg-surface p-3"
  >
    <BookCover book={{ title, cover }} size="small" />
    <View className="flex-1">
      <Text className="text-base font-sansSemibold text-text" numberOfLines={2}>
        {title}
      </Text>
      {author ? (
        <Text
          className="mt-1 text-sm font-sans text-text-muted"
          numberOfLines={1}
        >
          {author}
        </Text>
      ) : null}
    </View>
  </Pressable>
);
