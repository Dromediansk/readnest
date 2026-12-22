import { ScrollView, Text, View } from "react-native";
import { Stack } from "expo-router";

const PRIVACY_POLICY = `
This app respects your privacy and is designed to work without collecting personal data.

Data Collection

The developer does not collect any personal data.

Your books, ideas, notes, tags, and review history are stored locally on your device.
Ideas, notes, and tags are never sent anywhere by the app.

Data Storage

Your data remains on your device and is not accessible to the developer.
If you delete the app, all data it stored on the device is removed.
If your phone's own backup is turned on, for example to your Google account, it may include the app's data. You control this in your phone's settings.

Third-Party Services

The app does not use advertising, tracking, or analytics services to follow what you do.
One component, Google's ML Kit, sends Google technical data about its own use. See Camera below.

Finding Books

When you search for a book or scan its barcode, the app sends the title or author you type, or the ISBN, to Open Library (openlibrary.org), a service of the Internet Archive, to find the author and cover. Searching starts while you type.
When you choose "Find cover" or "Find online" for a book you already have, the app sends its title and author.
Book covers are loaded from its servers and then kept on your device.
As with any internet request, the service can see your IP address. The app sends nothing else about you, and requests go directly from your device, not through the developer.
You can also add books without searching, by typing the details yourself.

Camera

The camera is used only when you scan a book's barcode. The app does not save or send these images.
On Android, Google's ML Kit reads the barcode on your device and does not send the images or results to Google.
ML Kit does send Google technical data for diagnostics and usage analytics, such as device and app information, an identifier, performance, and error codes. Google's privacy policy applies to it (policies.google.com/privacy).

Reminders

If you turn on the daily reminder, it is created on your device. It shows only how many ideas are ready, never their text.

App Updates

The app uses Expo's over-the-air update service to deliver improvements.
On launch, it checks Expo's servers for a new version, which involves a basic technical request (such as app and device runtime information).
No personal data, books, ideas, or activity data is sent during this check.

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

Last updated: 22.12.2026`;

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
