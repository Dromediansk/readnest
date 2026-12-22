/* eslint-disable @typescript-eslint/no-require-imports */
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
    dismissTo: jest.fn(),
    navigate: jest.fn(),
  },
  useLocalSearchParams: jest.fn(() => ({})),
  usePathname: jest.fn(() => "/"),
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
  // Screens stay focused in tests. Call the effect's cleanup to simulate leaving.
  useFocusEffect: jest.fn(),
}));

// Mock AsyncStorage (official mock)
jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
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
  KeyboardAwareScrollView: ({ children }: { children: React.ReactNode }) =>
    children,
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
  const MockIcon = (props: { name: string; size?: number }) =>
    mockReact.createElement(Text, null, props.name);
  return { Ionicons: MockIcon, MaterialCommunityIcons: MockIcon };
});

// Mock @expo/react-native-action-sheet
jest.mock("@expo/react-native-action-sheet", () => ({
  ActionSheetProvider: ({ children }: { children: React.ReactNode }) =>
    children,
  useActionSheet: () => ({
    showActionSheetWithOptions: jest.fn(),
  }),
}));

// Mock expo-image with a plain Image, so tests can trigger onError
jest.mock("expo-image", () => {
  const mockReact = require("react");
  const { Image } = require("react-native");
  return {
    Image: (props: object) =>
      mockReact.createElement(Image, { testID: "book-cover", ...props }),
  };
});

// Mock expo-camera. Tests fire onBarcodeScanned on the "camera" element
jest.mock("expo-camera", () => {
  const mockReact = require("react");
  const { View } = require("react-native");
  return {
    CameraView: (props: object) =>
      mockReact.createElement(View, { testID: "camera", ...props }),
    useCameraPermissions: jest.fn(() => [
      { granted: true, canAskAgain: true },
      jest.fn(),
    ]),
  };
});

// Mock expo-notifications. Nothing is scheduled and permission is granted
jest.mock("expo-notifications", () => ({
  AndroidImportance: { DEFAULT: 5 },
  SchedulableTriggerInputTypes: { DATE: "date" },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn().mockResolvedValue(null),
  getPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  requestPermissionsAsync: jest.fn().mockResolvedValue({ granted: true }),
  cancelAllScheduledNotificationsAsync: jest.fn().mockResolvedValue(undefined),
  dismissAllNotificationsAsync: jest.fn().mockResolvedValue(undefined),
  scheduleNotificationAsync: jest.fn().mockResolvedValue("id"),
  addNotificationResponseReceivedListener: jest.fn(() => ({
    remove: jest.fn(),
  })),
}));
