import { router, Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View, type ColorValue } from "react-native";

import { themeColors as colors } from "@/utils/colors";
import { DEFAULT_HEADER_OPTIONS } from "@/utils/navigation";
import { useBooksStore } from "@/store/booksStore";
import { useReminders } from "@/utils/useReminders";

type IoniconName = keyof typeof Ionicons.glyphMap;

// RN 0.88 strict types widen ColorValue to include null/number, but Ionicons
// only accepts string | OpaqueColorValue. The tab bar always passes the
// string tint colors configured below.
type TabIconProps = {
  name: IoniconName;
  color: ColorValue;
  size: number;
};

const TabIcon = ({ name, color, size }: TabIconProps) => (
  <Ionicons name={name} size={size} color={color as string} />
);

export const TabsLayout = () => {
  const { books, hasHydrated } = useBooksStore();
  useReminders();

  return (
    <Tabs
      screenOptions={{
        ...DEFAULT_HEADER_OPTIONS,
        tabBarActiveTintColor: colors.brand.pressed,
        tabBarInactiveTintColor: colors.text.muted,

        tabBarActiveBackgroundColor: colors.brand.subtle,
        tabBarLabelStyle: {
          fontFamily: "Montserrat_500Medium",
        },
        tabBarStyle: {
          backgroundColor: colors.surface.DEFAULT,
          borderTopColor: colors.border.DEFAULT,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Today",
          headerTitleAlign: "left",
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="sunny-outline" color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="shelf"
        options={{
          title: !hasHydrated
            ? "Loading…"
            : books.length === 0
              ? "Shelf"
              : `${books.length} book${books.length === 1 ? "" : "s"}`,
          headerTitleAlign: "left",
          tabBarLabel: "Shelf",
          headerRight:
            !hasHydrated || books.length === 0
              ? undefined
              : () => (
                  <Pressable
                    onPress={() => router.push("/add-book")}
                    accessibilityRole="button"
                    accessibilityLabel="Add a new book"
                    style={{ marginRight: 12 }}
                    hitSlop={10}
                  >
                    <Text
                      style={{
                        color: colors.brand.DEFAULT,
                        fontFamily: "Montserrat_600SemiBold",
                        fontSize: 16,
                      }}
                    >
                      New book
                    </Text>
                  </Pressable>
                ),
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="library-outline" color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="add"
        listeners={{
          tabPress: (event) => {
            event.preventDefault();
            router.push("/capture");
          },
        }}
        options={{
          title: "Add an idea",
          tabBarAccessibilityLabel: "Add an idea",
          tabBarLabel: () => null,
          tabBarIconStyle: { width: 48, height: 48 },
          tabBarIcon: () => (
            <View className="h-12 w-12 items-center justify-center rounded-full bg-brand">
              <Ionicons name="add" size={28} color={colors.text.inverse} />
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="ideas"
        options={{
          headerShown: false,
          title: "Ideas",
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="bulb-outline" color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="you"
        options={{
          title: "You",
          headerTitleAlign: "left",
          tabBarIcon: ({ color, size }) => (
            <TabIcon name="person-outline" color={color} size={size} />
          ),
        }}
      />
    </Tabs>
  );
};

export default TabsLayout;
