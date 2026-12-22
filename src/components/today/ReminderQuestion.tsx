import { Pressable, Text, View } from "react-native";

import { useSettingsStore } from "@/store/settingsStore";
import { enableReminders } from "@/utils/reminders";

/** Asked once, after the first review. Later it can be changed in You. */
export const ReminderQuestion = () => {
  const { hasHydrated, reminderAsked, reminderTime, updateSettings } =
    useSettingsStore();
  if (!hasHydrated || reminderAsked) return null;

  return (
    <View className="gap-3 rounded-card border border-success-border bg-brand-subtle p-screen">
      <Text className="text-base font-sansSemibold text-text">
        Want a reminder when ideas are ready?
      </Text>
      <Text className="text-sm font-sans text-text-muted">
        One a day at {reminderTime}, and none when nothing is due. You can
        change it in You.
      </Text>
      <View className="mt-1 flex-row gap-3">
        <Pressable
          onPress={() => enableReminders()}
          accessibilityRole="button"
          accessibilityLabel="Remind me"
          className="rounded-control bg-brand px-screen py-field"
        >
          <Text className="text-base font-sansSemibold text-text-inverse">
            Remind me
          </Text>
        </Pressable>
        <Pressable
          onPress={() => updateSettings({ reminderAsked: true })}
          accessibilityRole="button"
          accessibilityLabel="No, thanks"
          className="px-card py-field"
        >
          <Text className="text-base font-sansSemibold text-text-muted">
            No, thanks
          </Text>
        </Pressable>
      </View>
    </View>
  );
};
