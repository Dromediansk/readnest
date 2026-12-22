import { Image, Modal, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Application from "expo-application";

type AboutModalProps = {
  visible: boolean;
  onClose: () => void;
};

export const AboutModal = ({ visible, onClose }: AboutModalProps) => {
  const appName = Application.applicationName ?? "Readnest";
  const version = Application.nativeApplicationVersion;
  const build = Application.nativeBuildVersion;

  const versionLabel = (() => {
    if (version && build && __DEV__) return `Version ${version} (${build})`;
    if (version) return `Version ${version}`;
    return "";
  })();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        className="flex-1 justify-end bg-text/30 px-2 pb-28"
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close about modal"
      >
        <Pressable
          className="rounded-card border border-border bg-surface px-card py-card"
          onPress={(e) => e.stopPropagation()}
          accessibilityRole="none"
        >
          <View className="flex-row items-center justify-between gap-3">
            <Text className="flex-1 text-base font-sansSemibold text-brand">
              About
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close"
              hitSlop={10}
            >
              <Ionicons name="close" size={22} />
            </Pressable>
          </View>

          <View className="mt-4 items-center gap-3">
            <Image
              source={require("../../assets/icon.png")}
              style={{ width: 80, height: 80 }}
              className="rounded-card"
              resizeMode="contain"
              accessibilityLabel="Readnest app icon"
            />
            <Text className="text-lg font-sansBold text-text">{appName}</Text>
            {versionLabel ? (
              <Text className="text-sm font-sans text-text-muted">
                {versionLabel}
              </Text>
            ) : null}
            <Text className="text-center text-sm font-sans text-text-subtle">
              Track your books, keep the ideas that matter.
            </Text>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};
