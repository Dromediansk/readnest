import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { Stack } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import Ionicons from "@expo/vector-icons/Ionicons";
import { cssInterop } from "nativewind";

const TailwindIonicons = cssInterop(Ionicons, { className: "style" });

const PRIVACY_POLICY_BEFORE_WEB = `
This app respects your privacy and is designed to work without collecting personal data.

Data Collection

The app does not collect, transmit, or store any personal data on external servers.

All books, insights, tags, and activity data are stored locally on your device.

Data Storage

Your data remains on your device and is not accessible to the developer.
If you delete the app, all stored data is permanently removed.

Third-Party Services

The app does not use third-party analytics, advertising, or tracking services.

Donations

The app includes an optional "Support the Developer" button that opens an external donation platform in your browser.
This is a link to a third-party website Buy Me a Coffee.
The app does not process, receive, or store any payment information.
Any donations are handled entirely by the external platform according to their privacy policies.
Donations are optional and do not unlock any features or content in the app.

Your Control

You are fully in control of your data.
There is currently no account system or cloud synchronization.

Changes to This Policy

If privacy-related features are added in the future, this policy will be updated and users will be informed.

Contact

If you have questions about privacy, you can contact:

Bitloom s. r. o.
Email: info@bitloom.sk`;

const PRIVACY_POLICY_AFTER_WEB = `\nLast updated: 15.02.2026`;

const openBitloomWebsite = async () => {
  const url = "https://bitloom.sk";

  try {
    await WebBrowser.openBrowserAsync(url);
  } catch {
    Alert.alert("Unable to open link", `\nVisit ${url} in your browser`);
  }
};

export const PrivacyPolicyModal = () => {
  return (
    <View className="flex-1 bg-surface-screen">
      <Stack.Screen
        options={{
          title: "Privacy Policy",
          headerTitleAlign: "left",
        }}
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 pb-10"
        showsVerticalScrollIndicator
      >
        <View className="rounded-card border border-border bg-surface px-card">
          <Text className="text-sm font-sans text-text leading-6">
            {PRIVACY_POLICY_BEFORE_WEB}
          </Text>
          <Pressable
            onPress={openBitloomWebsite}
            className="flex-row items-center"
            accessibilityRole="link"
            accessibilityLabel="Open bitloom.sk website"
          >
            <Text className="text-sm font-sans text-text leading-6">
              Web: bitloom.sk
            </Text>
            <TailwindIonicons
              name="open-outline"
              className="text-xs text-text ml-1"
            />
          </Pressable>
          <Text className="text-sm font-sans text-text leading-6 pb-card">
            {PRIVACY_POLICY_AFTER_WEB}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

export default PrivacyPolicyModal;
