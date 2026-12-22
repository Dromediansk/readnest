import { router, Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text } from "react-native";

import { themeColors as colors } from "@/utils/colors";
import { DEFAULT_HEADER_OPTIONS } from "@/utils/navigation";
import { useBooksStore } from "@/store/booksStore";

export const TabsLayout = () => {
  const { books, hasHydrated } = useBooksStore();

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
            <Ionicons name="sunny-outline" size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="shelf"
        options={{
          title: !hasHydrated
            ? "Loading…"
            : books.length === 0
              ? "Library"
              : `${books.length} book${books.length === 1 ? "" : "s"}`,
          headerTitleAlign: "left",
          tabBarLabel: "Library",
          headerRight:
            hasHydrated && books.length === 0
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
            <Ionicons name="library-outline" size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="insights"
        options={{
          headerShown: false,
          title: "Insights",
          headerTitleAlign: "left",
          tabBarLabel: "Insights",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="bulb-outline" size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="timeline"
        options={{
          headerShown: false,
          title: "Timeline",
          headerTitleAlign: "left",
          tabBarLabel: "Timeline",
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="time-outline" size={size} color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="more"
        options={{
          title: "More",
          headerTitleAlign: "left",
          tabBarLabel: "More",
          tabBarIcon: ({ color, size }) => (
            <Ionicons
              name="ellipsis-horizontal"
              size={size}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
};

export default TabsLayout;
