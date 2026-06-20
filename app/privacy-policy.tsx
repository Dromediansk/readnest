import { ScrollView, Text, View } from "react-native";
import { Stack } from "expo-router";

const PRIVACY_POLICY = `
This app respects your privacy and is designed to work without collecting personal data.

Data Collection

The app does not collect, transmit, or store any personal data on external servers.

All books, insights, tags, and activity data are stored locally on your device.

Data Storage

Your data remains on your device and is not accessible to the developer.
If you delete the app, all stored data is permanently removed.

Third-Party Services

The app does not use third-party analytics, advertising, or tracking services.

App Updates

The app uses Expo's over-the-air update service to deliver improvements.
On launch, it checks Expo's servers for a new version, which involves a basic technical request (such as app and device runtime information).
No personal data, books, insights, or activity data is sent during this check.

Contact

The app includes options to contact the developer by email (info@bitloom.sk) or by opening the developer's website (bitloom.sk) in your browser.
These open your external email or browser app and are handled according to those services' own privacy policies.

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

Last updated: 20.06.2026`;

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
          <Text className="text-sm font-sans text-text leading-6 pb-card">
            {PRIVACY_POLICY}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

export default PrivacyPolicyModal;
