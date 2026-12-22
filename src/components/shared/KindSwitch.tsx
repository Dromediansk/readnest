import { Pressable, Text, View } from "react-native";

import type { InsightKind } from "@/types/insight";

const KINDS: { value: InsightKind; label: string }[] = [
  { value: "quote", label: "Quote" },
  { value: "idea", label: "My idea" },
];

type KindSwitchProps = {
  /** Undefined for ideas saved before 1.1.0. */
  value?: InsightKind;
  onChange: (kind: InsightKind) => void;
};

export const KindSwitch = ({ value, onChange }: KindSwitchProps) => (
  <View className="flex-row rounded-control border border-border bg-surface p-1">
    {KINDS.map((kind) => {
      const isSelected = kind.value === value;
      return (
        <Pressable
          key={kind.value}
          onPress={() => onChange(kind.value)}
          accessibilityRole="button"
          accessibilityLabel={kind.label}
          accessibilityState={{ selected: isSelected }}
          hitSlop={6}
          className={`rounded-lg px-card py-2 ${isSelected ? "bg-brand" : ""}`}
        >
          <Text
            className={`text-sm font-sansSemibold ${
              isSelected ? "text-text-inverse" : "text-text-muted"
            }`}
          >
            {kind.label}
          </Text>
        </Pressable>
      );
    })}
  </View>
);
