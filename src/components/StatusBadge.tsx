import { Pressable, Text, View } from "react-native";

import type { BookStatus } from "@/types/book";

type StatusBadgeProps = {
  status: BookStatus;
  onPress?: () => void;
};

const STATUS_META: Record<
  BookStatus,
  {
    label: string;
    containerClassName: string;
    textClassName: string;
  }
> = {
  "to-read": {
    label: "To Read",
    containerClassName: "border border-warning-border bg-warning-bg",
    textClassName: "text-warning-text",
  },
  reading: {
    label: "Reading",
    containerClassName: "border border-info-border bg-info-bg",
    textClassName: "text-info-text",
  },
  finished: {
    label: "Finished",
    containerClassName: "border border-success-border bg-success-bg",
    textClassName: "text-success-text",
  },
};

export const StatusBadge = ({ status, onPress }: StatusBadgeProps) => {
  const meta = STATUS_META[status];

  const Wrapper = onPress ? Pressable : View;

  return (
    <Wrapper
      testID="status-badge"
      onPress={onPress}
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={onPress ? `Status: ${meta.label}. Tap to change.` : undefined}
      className={`rounded-full px-2 py-1 ${meta.containerClassName}`}
    >
      <Text className={`text-xs font-sansMedium ${meta.textClassName}`}>
        {meta.label}
      </Text>
    </Wrapper>
  );
};
