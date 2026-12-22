import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { IdeaText } from "@/components/IdeaText";
import type { Insight, ReviewOutcome } from "@/types/insight";
import { themeColors } from "@/utils/colors";
import { MAX_INSIGHT_CONTENT_CHARS } from "@/utils/contants";
import { formatRelativeTime } from "@/utils/helpers";

type Writing = "sharpen" | "apply";

const FIELDS: Record<Writing, { label: string; placeholder: string }> = {
  sharpen: {
    label: "In your own words",
    placeholder: "What does it mean to you?",
  },
  apply: {
    label: "What will you try?",
    placeholder: "One small thing you can do this week",
  },
};

const SECONDARY: {
  outcome: Exclude<ReviewOutcome, "keep">;
  label: string;
  caption: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    outcome: "sharpen",
    label: "Sharpen",
    caption: "Own words",
    icon: "pencil-outline",
  },
  {
    outcome: "apply",
    label: "Apply",
    caption: "Try it out",
    icon: "flash-outline",
  },
  {
    outcome: "letgo",
    label: "Let go",
    caption: "Stop showing",
    icon: "leaf-outline",
  },
];

type ReviewCardProps = {
  insight: Insight;
  bookTitle?: string;
  onReview: (outcome: ReviewOutcome, text?: string) => void;
  onWritingChange: (isWriting: boolean) => void;
};

export const ReviewCard = ({
  insight,
  bookTitle,
  onReview,
  onWritingChange,
}: ReviewCardProps) => {
  const [writing, setWriting] = useState<Writing | null>(null);
  const [text, setText] = useState("");
  const canSave = text.trim().length > 0;

  const source = [
    bookTitle,
    insight.page && `p. ${insight.page}`,
    formatRelativeTime(insight.createdAt),
  ]
    .filter(Boolean)
    .join(" · ");

  const startWriting = (next: Writing) => {
    setText(next === "sharpen" ? (insight.note ?? "") : "");
    setWriting(next);
    onWritingChange(true);
  };

  const cancelWriting = () => {
    setWriting(null);
    onWritingChange(false);
  };

  return (
    <View className="flex-1">
      <KeyboardAwareScrollView
        bottomOffset={96}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, padding: 16 }}
      >
        <View className="gap-4 rounded-card border border-border bg-surface p-screen">
          <IdeaText
            // The note is in the field while it is being rewritten.
            insight={
              writing === "sharpen" ? { ...insight, note: undefined } : insight
            }
            size="large"
          />
          <Text className="text-sm font-sans text-text-muted">{source}</Text>
        </View>

        {writing ? (
          <View className="mt-4 gap-2">
            <Text className="text-sm font-sansMedium text-text">
              {FIELDS[writing].label}
            </Text>
            <TextInput
              value={text}
              onChangeText={setText}
              accessibilityLabel={FIELDS[writing].label}
              placeholder={FIELDS[writing].placeholder}
              placeholderTextColor={themeColors.text.placeholder}
              autoFocus
              multiline
              maxLength={MAX_INSIGHT_CONTENT_CHARS}
              textAlignVertical="top"
              className="min-h-24 rounded-control border border-border bg-surface px-card py-field text-base font-sans text-text"
            />
            {writing === "apply" ? (
              <Text className="text-sm font-sans text-text-muted">
                In a week, Readnest asks how it went.
              </Text>
            ) : null}
            <View className="mt-2 flex-row justify-end gap-3">
              <Pressable
                onPress={cancelWriting}
                accessibilityRole="button"
                accessibilityLabel="Cancel"
                className="rounded-control px-card py-field"
              >
                <Text className="text-base font-sansSemibold text-text-muted">
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                onPress={() => onReview(writing, text)}
                disabled={!canSave}
                accessibilityRole="button"
                accessibilityLabel="Save"
                accessibilityState={{ disabled: !canSave }}
                className={`rounded-control bg-brand px-screen py-field ${canSave ? "" : "opacity-40"}`}
              >
                <Text className="text-base font-sansSemibold text-text-inverse">
                  Save
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </KeyboardAwareScrollView>

      {writing ? null : (
        <View className="gap-3 px-card pb-card pt-2">
          <Pressable
            onPress={() => onReview("keep")}
            accessibilityRole="button"
            accessibilityLabel="Keep"
            accessibilityHint="Shows this idea again later"
            className="rounded-control bg-brand py-button active:bg-brand-pressed"
          >
            <Text className="text-center text-base font-sansSemibold text-text-inverse">
              Keep
            </Text>
          </Pressable>
          <View className="flex-row gap-3">
            {SECONDARY.map(({ outcome, label, caption, icon }) => (
              <Pressable
                key={outcome}
                onPress={() =>
                  outcome === "letgo"
                    ? onReview(outcome)
                    : startWriting(outcome)
                }
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityHint={caption}
                className="flex-1 items-center rounded-control border border-border bg-surface px-1 py-3 active:bg-surface-muted"
              >
                <Ionicons
                  name={icon}
                  size={20}
                  color={themeColors.brand.DEFAULT}
                />
                <Text className="mt-1 text-sm font-sansSemibold text-text">
                  {label}
                </Text>
                <Text className="text-center text-xs font-sans text-text-muted">
                  {caption}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
    </View>
  );
};
