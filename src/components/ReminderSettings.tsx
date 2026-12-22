import { useEffect, useState } from "react";
import {
  AppState,
  Platform,
  Pressable,
  Switch,
  Text,
  View,
} from "react-native";
import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import dayjs from "dayjs";

import { OpenSettingsButton } from "@/components/shared/OpenSettingsButton";
import { useSettingsStore } from "@/store/settingsStore";
import { themeColors } from "@/utils/colors";
import { canNotify, enableReminders } from "@/utils/reminders";

const toDate = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return dayjs().hour(hours).minute(minutes).second(0).toDate();
};

export const ReminderSettings = () => {
  const { reminderEnabled, reminderTime, updateSettings } = useSettingsStore();
  const [isAllowed, setIsAllowed] = useState(true);
  const [wasRefused, setWasRefused] = useState(false);
  const isBlocked = !isAllowed && (reminderEnabled || wasRefused);

  useEffect(() => {
    const check = async () => setIsAllowed(await canNotify());
    void check();
    // The reader may come back from system settings.
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void check();
    });
    return () => subscription.remove();
  }, []);

  const toggle = async (isOn: boolean) => {
    if (!isOn) {
      updateSettings({ reminderEnabled: false, reminderAsked: true });
      return;
    }
    const allowed = await enableReminders();
    setIsAllowed(allowed);
    setWasRefused(!allowed);
  };

  const setTime = (date?: Date) => {
    if (date) updateSettings({ reminderTime: dayjs(date).format("HH:mm") });
  };

  return (
    <View className="gap-3 rounded-card border border-border bg-surface px-card py-3">
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1">
          <Text className="text-base font-sansSemibold text-text">
            Daily reminder
          </Text>
          <Text className="mt-0.5 text-sm font-sans text-text-muted">
            Only on days when ideas are ready
          </Text>
        </View>
        <Switch
          value={reminderEnabled}
          onValueChange={toggle}
          accessibilityLabel="Daily reminder"
          trackColor={{
            true: themeColors.brand.DEFAULT,
            false: themeColors.border.strong,
          }}
          thumbColor={themeColors.surface.DEFAULT}
        />
      </View>

      {isBlocked ? (
        <View className="gap-3">
          <Text className="text-sm font-sans text-text">
            Notifications are turned off for Readnest.
          </Text>
          <OpenSettingsButton />
        </View>
      ) : reminderEnabled ? (
        <View className="flex-row items-center justify-between">
          <Text className="text-base font-sans text-text">Time</Text>
          {Platform.OS === "ios" ? (
            <DateTimePicker
              value={toDate(reminderTime)}
              mode="time"
              display="compact"
              onChange={(_, date) => setTime(date)}
              accentColor={themeColors.brand.DEFAULT}
            />
          ) : (
            <Pressable
              onPress={() =>
                DateTimePickerAndroid.open({
                  value: toDate(reminderTime),
                  mode: "time",
                  is24Hour: true,
                  onChange: (event, date) => {
                    if (event.type === "set") setTime(date);
                  },
                })
              }
              accessibilityRole="button"
              accessibilityLabel={`Reminder time, ${reminderTime}`}
              hitSlop={8}
              className="rounded-control border border-border px-card py-2"
            >
              <Text className="text-base font-sansMedium text-text">
                {reminderTime}
              </Text>
            </Pressable>
          )}
        </View>
      ) : null}
    </View>
  );
};
