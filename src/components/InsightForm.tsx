import { forwardRef, useEffect, useImperativeHandle } from "react";
import { Text, TextInput, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { CharacterCountHint } from "@/components/shared/CharacterCountHint";
import { KindSwitch } from "@/components/shared/KindSwitch";
import { PageField } from "@/components/shared/PageField";
import type { InsightKind } from "@/types/insight";
import { themeColors } from "@/utils/colors";
import {
  MAX_INSIGHT_CONTENT_CHARS,
  MAX_INSIGHT_TAGS_CHARS,
} from "@/utils/contants";

export type InsightFormHandle = {
  submit: () => void;
};

export type InsightDraft = {
  content: string;
  /** Undefined for ideas saved before 1.1.0. */
  kind?: InsightKind;
  page: string;
  note: string;
  tags: string;
};

type InsightFormProps = {
  draft: InsightDraft;
  onChange: (draft: InsightDraft) => void;
  onSubmit: () => void;
  onCanSubmitChange?: (canSubmit: boolean) => void;
};

const FIELD_CLASS =
  "rounded-control border border-border bg-surface px-card py-field text-base font-sans text-text";

export const InsightForm = forwardRef<InsightFormHandle, InsightFormProps>(
  ({ draft, onChange, onSubmit, onCanSubmitChange }, ref) => {
    const canSubmit =
      draft.content.trim().length > 0 &&
      draft.content.length <= MAX_INSIGHT_CONTENT_CHARS;

    useEffect(() => {
      onCanSubmitChange?.(canSubmit);
    }, [canSubmit, onCanSubmitChange]);

    useImperativeHandle(ref, () => ({
      submit: () => {
        if (canSubmit) onSubmit();
      },
    }));

    return (
      <KeyboardAwareScrollView
        bottomOffset={62}
        contentContainerStyle={{ flexGrow: 1, padding: 16, gap: 16 }}
        keyboardShouldPersistTaps="handled"
        className="flex-1 bg-surface-muted"
      >
        <View>
          <TextInput
            testID="insight-content-input"
            value={draft.content}
            onChangeText={(content) => onChange({ ...draft, content })}
            accessibilityLabel="Your idea"
            className={`min-h-40 ${FIELD_CLASS}`}
            multiline
            textAlignVertical="top"
          />
          <CharacterCountHint
            current={draft.content.length}
            max={MAX_INSIGHT_CONTENT_CHARS}
          />
        </View>

        <View className="flex-row flex-wrap items-center justify-between gap-3">
          <KindSwitch
            value={draft.kind}
            onChange={(kind) => onChange({ ...draft, kind })}
          />
          <PageField
            value={draft.page}
            onChange={(page) => onChange({ ...draft, page })}
          />
        </View>

        <View>
          <Text className="mb-2 text-sm font-sansMedium text-text">
            In your own words
          </Text>
          <TextInput
            testID="insight-note-input"
            value={draft.note}
            onChangeText={(note) => onChange({ ...draft, note })}
            accessibilityLabel="In your own words"
            placeholder="What does it mean to you?"
            placeholderTextColor={themeColors.text.placeholder}
            className={`min-h-20 ${FIELD_CLASS}`}
            multiline
            textAlignVertical="top"
            maxLength={MAX_INSIGHT_CONTENT_CHARS}
          />
        </View>

        <View>
          <Text className="mb-2 text-sm font-sansMedium text-text">Tags</Text>
          <TextInput
            testID="insight-tags-input"
            value={draft.tags}
            onChangeText={(tags) => onChange({ ...draft, tags })}
            accessibilityLabel="Tags"
            placeholder="e.g. inspiring, focus, habits"
            placeholderTextColor={themeColors.text.placeholder}
            className={FIELD_CLASS}
            autoCapitalize="none"
            maxLength={MAX_INSIGHT_TAGS_CHARS}
          />
          <Text className="mt-2 text-xs font-sans text-text-subtle">
            Separate tags with commas.
          </Text>
        </View>
      </KeyboardAwareScrollView>
    );
  },
);

InsightForm.displayName = "InsightForm";
