import { Pressable, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { CharacterCountHint } from "@/components/shared/CharacterCountHint";
import { KindSwitch } from "@/components/shared/KindSwitch";
import { PageField } from "@/components/shared/PageField";
import type { InsightKind } from "@/types/insight";
import { themeColors } from "@/utils/colors";
import { MAX_INSIGHT_CONTENT_CHARS } from "@/utils/contants";

export type CaptureDraft = {
  content: string;
  kind: InsightKind;
  page: string;
};

type TypeModeProps = {
  draft: CaptureDraft;
  onChange: (draft: CaptureDraft) => void;
  onScanInstead?: () => void;
};

export const TypeMode = ({ draft, onChange, onScanInstead }: TypeModeProps) => (
  <KeyboardAwareScrollView
    bottomOffset={24}
    keyboardShouldPersistTaps="handled"
    contentContainerStyle={{ flexGrow: 1, padding: 16 }}
  >
    <TextInput
      testID="insight-content-input"
      value={draft.content}
      onChangeText={(content) => onChange({ ...draft, content })}
      placeholder={
        draft.kind === "quote"
          ? "Write down the passage you want to keep"
          : "What do you want to remember?"
      }
      placeholderTextColor={themeColors.text.placeholder}
      accessibilityLabel="Your idea"
      multiline
      autoFocus
      textAlignVertical="top"
      className="min-h-40 rounded-card border border-border bg-surface px-card py-field text-lg font-sans text-text"
    />
    <CharacterCountHint
      current={draft.content.length}
      max={MAX_INSIGHT_CONTENT_CHARS}
    />

    <View className="mt-3 flex-row flex-wrap items-center justify-between gap-3">
      <KindSwitch
        value={draft.kind}
        onChange={(kind) => onChange({ ...draft, kind })}
      />
      <PageField
        value={draft.page}
        onChange={(page) => onChange({ ...draft, page })}
      />
    </View>

    {onScanInstead ? (
      <Pressable
        onPress={onScanInstead}
        accessibilityRole="button"
        accessibilityLabel="Scan instead"
        hitSlop={10}
        className="mt-6 flex-row items-center justify-center gap-2"
      >
        <Ionicons
          name="scan-outline"
          size={18}
          color={themeColors.brand.DEFAULT}
        />
        <Text className="text-base font-sansSemibold text-brand">
          Scan instead
        </Text>
      </Pressable>
    ) : null}
  </KeyboardAwareScrollView>
);
