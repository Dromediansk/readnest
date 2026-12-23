import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { IdeaText } from "@/components/IdeaText";
import type { ExperimentAnswer, Insight } from "@/types/insight";
import { themeColors } from "@/utils/colors";
import { MAX_INSIGHT_CONTENT_CHARS } from "@/utils/contants";

const ANSWERS: { value: ExperimentAnswer; label: string }[] = [
  { value: "worked", label: "It worked" },
  { value: "didnt", label: "It didn’t" },
  { value: "notyet", label: "Not yet" },
];

type ExperimentCardProps = {
  insight: Insight;
  bookTitle?: string;
  onAnswer: (answer: ExperimentAnswer, reflection: string) => void;
  onWritingChange: (isWriting: boolean) => void;
};

export const ExperimentCard = ({
  insight,
  bookTitle,
  onAnswer,
  onWritingChange,
}: ExperimentCardProps) => {
  const [reflection, setReflection] = useState(
    insight.experiment?.reflection ?? "",
  );

  return (
    <View className="flex-1">
      <KeyboardAwareScrollView
        bottomOffset={96}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, padding: 16, gap: 16 }}
      >
        <View className="gap-2 rounded-card border border-success-border bg-brand-subtle p-screen">
          <Text className="text-sm font-sansSemibold text-brand-pressed">
            Did it work?
          </Text>
          <Text className="text-xl font-sansMedium text-text">
            {insight.experiment?.note}
          </Text>
        </View>

        <View className="gap-3 rounded-card border border-border bg-surface p-card">
          <IdeaText insight={insight} />
          {bookTitle ? (
            <Text className="text-sm font-sans text-text-muted">
              {bookTitle}
            </Text>
          ) : null}
        </View>

        <TextInput
          value={reflection}
          onChangeText={(text) => {
            setReflection(text);
            onWritingChange(text.length > 0);
          }}
          accessibilityLabel="What happened? (optional)"
          placeholder="What happened? (optional)"
          placeholderTextColor={themeColors.text.placeholder}
          multiline
          maxLength={MAX_INSIGHT_CONTENT_CHARS}
          className="rounded-control border border-border bg-surface px-card py-field text-base font-sans text-text"
        />

        {/* Next to the field, so the keyboard doesn’t cover them. */}
        <View className="flex-row gap-3">
          {ANSWERS.map(({ value, label }) => {
            const isPrimary = value === "worked";
            return (
              <Pressable
                key={value}
                onPress={() => onAnswer(value, reflection)}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityHint={
                  value === "notyet" ? "Asks again in a week" : undefined
                }
                className={`flex-1 justify-center rounded-control border px-1 py-button ${
                  isPrimary
                    ? "border-brand bg-brand"
                    : "border-border bg-surface active:bg-surface-muted"
                }`}
              >
                <Text
                  className={`text-center text-sm font-sansSemibold ${
                    isPrimary ? "text-text-inverse" : "text-text"
                  }`}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
};
