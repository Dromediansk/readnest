import { Text, TextInput, View } from "react-native";

import { themeColors } from "@/utils/colors";

const MAX_DIGITS = 4;

type PageFieldProps = {
  value: string;
  onChange: (value: string) => void;
};

export const parsePage = (value: string): number | undefined =>
  Number(value) || undefined;

export const PageField = ({ value, onChange }: PageFieldProps) => (
  <View className="flex-row items-center gap-2">
    <Text className="text-sm font-sansMedium text-text-muted">Page</Text>
    <TextInput
      testID="page-input"
      value={value}
      onChangeText={(text) =>
        onChange(text.replace(/\D/g, "").slice(0, MAX_DIGITS))
      }
      keyboardType="number-pad"
      placeholder="–"
      placeholderTextColor={themeColors.text.placeholder}
      accessibilityLabel="Page number"
      className="w-20 rounded-control border border-border bg-surface px-3 py-2 text-center text-base font-sans text-text"
    />
  </View>
);
