import { Linking, Pressable, Text } from "react-native";

export const OpenSettingsButton = () => (
  <Pressable
    onPress={() => Linking.openSettings()}
    accessibilityRole="button"
    accessibilityLabel="Open settings"
    hitSlop={10}
    className="self-center rounded-control border border-border bg-surface px-card py-field"
  >
    <Text className="text-base font-sansSemibold text-brand">
      Open settings
    </Text>
  </Pressable>
);
