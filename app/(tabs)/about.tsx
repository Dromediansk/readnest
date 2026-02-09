import { useMemo } from "react";
import * as WebBrowser from "expo-web-browser";
import { Alert, Image, Pressable, Text, View } from "react-native";
import * as Linking from "expo-linking";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as Application from "expo-application";

import themeColors from "@/utils/colors";

const CONTACT_EMAIL = "info@bitloom.sk";

type RowProps = {
  title: string;
  subtitle?: string;
  onPress?: () => void;
  accessibilityLabel: string;
};

const Row = ({ title, subtitle, onPress, accessibilityLabel }: RowProps) => {
  const content = (
    <View className="flex-row items-center justify-between">
      <View className="flex-1">
        <Text className="text-base font-sansSemibold text-text">{title}</Text>
        {subtitle ? (
          <Text className="mt-1 text-sm font-sans text-text-muted">
            {subtitle}
          </Text>
        ) : null}
      </View>

      {onPress && (
        <Ionicons
          name="chevron-forward"
          size={18}
          color={themeColors.text.muted}
        />
      )}
    </View>
  );

  return onPress ? (
    <Pressable
      onPress={onPress}
      className="rounded-card border border-border bg-surface px-card py-card"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      hitSlop={10}
    >
      {content}
    </Pressable>
  ) : (
    <View className="rounded-card border border-border bg-surface px-card py-card">
      {content}
    </View>
  );
};

export const AboutTabScreen = () => {
  const { appName, versionLabel } = useMemo(() => {
    const name = Application.applicationName ?? "Readnest";
    const version = Application.nativeApplicationVersion;
    const build = Application.nativeBuildVersion;

    const label = (() => {
      // Only show build number in development
      if (version && build && __DEV__) return `${version}. Build: ${build}`;
      if (version) return version;
      if (build && __DEV__) return build;
      return "";
    })();

    return { appName: name, versionLabel: label };
  }, []);

  const openPrivacyPolicy = () => {
    router.push("/privacy-policy");
  };

  const openEmail = async () => {
    const url = `mailto:${CONTACT_EMAIL}`;

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Unable to open Email app", `\nEmail us at ${CONTACT_EMAIL}`);
    }
  };

  const openBitloomWebsite = async () => {
    const url = "https://bitloom.sk";

    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      Alert.alert("Unable to open link", `\nVisit ${url} in your browser`);
    }
  };

  const openDonation = async () => {
    const url = "https://buymeacoffee.com/bitloom";

    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      Alert.alert("Unable to open link", `\nVisit ${url} in your browser`);
    }
  };

  return (
    <View className="flex-1 bg-surface-screen px-4 py-screen">
      <View className="items-center pb-card">
        <View className="bg-white rounded-card border border-border p-4">
          <Image
            source={require("../../assets/icon.png")}
            style={{ width: 150, height: 150 }}
            resizeMode="contain"
            accessibilityLabel="App logo"
          />
        </View>
      </View>

      <Row
        title={appName}
        subtitle={versionLabel ? `Version ${versionLabel}` : undefined}
        accessibilityLabel={
          versionLabel ? `${appName}, version ${versionLabel}` : appName
        }
      />

      <Text className="mt-8 mb-3 text-sm font-sansSemibold text-text-subtle">
        Contact
      </Text>
      <Row
        title="Write us a feedback via Email"
        subtitle={CONTACT_EMAIL}
        onPress={openEmail}
        accessibilityLabel={`Write Email to ${CONTACT_EMAIL}`}
      />

      <Text className="mt-8 mb-3 text-sm font-sansSemibold text-text-subtle">
        Support
      </Text>
      <Row
        title="Support the Developer"
        subtitle="Buy me a coffee ☕"
        onPress={openDonation}
        accessibilityLabel="Support the developer"
      />

      <View className="py-card flex-row items-center justify-center flex-wrap mt-auto">
        <Pressable
          onPress={openPrivacyPolicy}
          accessibilityRole="link"
          accessibilityLabel="View Privacy Policy"
          hitSlop={10}
        >
          <Text className="text-center text-base font-sans text-text-muted">
            Privacy Policy
          </Text>
        </Pressable>
        <Text className="text-center text-base font-sans text-text-muted px-4">
          {"\u00B7"}
        </Text>
        <Pressable
          onPress={openBitloomWebsite}
          accessibilityRole="link"
          accessibilityLabel="Visit Bitloom website"
          hitSlop={10}
          className="flex-row items-center"
        >
          <Text className="text-center text-base font-sans text-text-muted">
            Made by Bitloom
          </Text>
          <Ionicons
            name="open-outline"
            size={16}
            color={themeColors.text.muted}
            style={{ marginLeft: 6 }}
          />
        </Pressable>
      </View>
    </View>
  );
};

export default AboutTabScreen;
