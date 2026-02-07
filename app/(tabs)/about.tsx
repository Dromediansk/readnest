import { useMemo } from "react";
import { Alert, Image, Pressable, Text, View } from "react-native";
import * as Linking from "expo-linking";
import { Ionicons } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import Constants from "expo-constants";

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
    <View className="flex-row items-center justify-between gap-3">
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
    const name =
      Constants.expoConfig?.name ?? Constants.expoConfig?.slug ?? "Readnest";

    const version =
      Constants.expoConfig?.version ?? Constants.nativeAppVersion ?? "";

    const build = Constants.nativeBuildVersion ?? "";

    const label = (() => {
      if (version && build) return `${version} (${build})`;
      if (version) return version;
      if (build) return build;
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
      await Linking.openURL(url);
    } catch {
      Alert.alert("Unable to open link", `\nVisit ${url} in your browser`);
    }
  };

  return (
    <View className="flex-1 bg-surface-screen px-4 py-screen">
      <Stack.Screen options={{ title: "About", headerTitleAlign: "left" }} />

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
        Legal
      </Text>
      <Row
        title="Privacy Policy"
        subtitle="How we handle your data"
        onPress={openPrivacyPolicy}
        accessibilityLabel="View Privacy Policy"
      />

      <Text className="mt-8 mb-3 text-sm font-sansSemibold text-text-subtle">
        Contact
      </Text>
      <Row
        title="Email"
        subtitle={CONTACT_EMAIL}
        onPress={openEmail}
        accessibilityLabel={`Write Email to ${CONTACT_EMAIL}`}
      />

      <View className="mt-auto">
        <Pressable
          onPress={openBitloomWebsite}
          accessibilityRole="link"
          accessibilityLabel="Visit Bitloom website"
          hitSlop={10}
        >
          <Text className="text-center text-xs font-sans text-text-muted">
            Made by Bitloom
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

export default AboutTabScreen;
