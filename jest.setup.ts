/* eslint-disable @typescript-eslint/no-require-imports */
// Force UTC timezone for deterministic date-based test results
process.env.TZ = "UTC";

import React from "react";

// Mock expo-crypto
jest.mock("expo-crypto", () => ({
  randomUUID: jest.fn(
    () => "mock-uuid-" + Math.random().toString(36).slice(2, 9),
  ),
}));

// Mock expo-router
jest.mock("expo-router", () => ({
  router: {
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    setParams: jest.fn(),
    navigate: jest.fn(),
  },
  useLocalSearchParams: jest.fn(() => ({})),
  useRouter: jest.fn(() => ({
    push: jest.fn(),
    replace: jest.fn(),
    back: jest.fn(),
    navigate: jest.fn(),
  })),
  Stack: {
    Screen: "Stack.Screen",
  },
  Link: "Link",
}));

// Mock AsyncStorage (official mock)
jest.mock(
  "@react-native-async-storage/async-storage",
  () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

// Mock react-native-safe-area-context
jest.mock("react-native-safe-area-context", () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
  SafeAreaView: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

// Mock react-native-reanimated
jest.mock("react-native-reanimated", () =>
  require("react-native-reanimated/mock"),
);

// Mock react-native-keyboard-controller
jest.mock("react-native-keyboard-controller", () => ({
  KeyboardProvider: ({ children }: { children: React.ReactNode }) => children,
  KeyboardAwareScrollView: ({
    children,
  }: {
    children: React.ReactNode;
  }) => children,
}));

// Mock nativewind cssInterop
jest.mock("nativewind", () => ({
  cssInterop: (component: unknown) => component,
}));

// Mock react-native-css-interop (nativewind's JSX transform layer)
jest.mock("react-native-css-interop", () => ({
  cssInterop: (component: unknown) => component,
  remapProps: (component: unknown) => component,
}));

// Mock @expo/vector-icons to prevent act() warnings from async font loading
jest.mock("@expo/vector-icons", () => {
  const mockReact = require("react");
  const { Text } = require("react-native");
  return {
    Ionicons: (props: { name: string; size?: number }) =>
      mockReact.createElement(Text, null, props.name),
  };
});

// Mock @expo/react-native-action-sheet
jest.mock("@expo/react-native-action-sheet", () => ({
  ActionSheetProvider: ({ children }: { children: React.ReactNode }) =>
    children,
  useActionSheet: () => ({
    showActionSheetWithOptions: jest.fn(),
  }),
}));

// Mock expo-notifications
jest.mock("expo-notifications", () => ({
  setNotificationHandler: jest.fn(),
  requestPermissionsAsync: jest.fn(() =>
    Promise.resolve({ status: "granted" }),
  ),
  getPermissionsAsync: jest.fn(() =>
    Promise.resolve({ status: "granted" }),
  ),
  scheduleNotificationAsync: jest.fn(() => Promise.resolve("mock-id")),
  cancelScheduledNotificationAsync: jest.fn(() => Promise.resolve()),
  setNotificationChannelAsync: jest.fn(() => Promise.resolve()),
  addNotificationResponseReceivedListener: jest.fn(() => ({
    remove: jest.fn(),
  })),
  AndroidImportance: { DEFAULT: 3 },
  SchedulableTriggerInputTypes: { DAILY: "daily", DATE: "date" },
}));
