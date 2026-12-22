import { Text, View } from "react-native";
import { router } from "expo-router";

import { PrimaryButton } from "./PrimaryButton";

type MessageProps = { title: string; text: string; actionLabel?: string };

/** Fills a screen that has nothing to show, with a way back. */
export const Message = ({
  title,
  text,
  actionLabel = "Close",
}: MessageProps) => (
  <View className="flex-1 items-center justify-center bg-surface px-2">
    <Text className="text-base font-sansMedium text-text">{title}</Text>
    <Text className="mt-2 text-sm font-sans text-text-muted">{text}</Text>
    <PrimaryButton
      label={actionLabel}
      onPress={() => router.back()}
      className="mt-6 px-card py-button"
    />
  </View>
);
