import { ScrollView, Text, View } from "react-native";
import { router, Stack } from "expo-router";

import IconButton from "@/components/shared/IconButton";

const PRIVACY_POLICY_PLACEHOLDER = `Privacy Policy (Placeholder)

We’re still preparing the final Privacy Policy text.

For now, this screen is a placeholder so we can validate the UI and the in-app flow.

What we plan to cover here:
• What data the app stores on your device
• Whether any data is sent to our servers
• How you can request deletion or export
• How we handle analytics and crash reports (if enabled)
• Contact information

Data storage
Readnest currently focuses on offline-first functionality. Your library and insights are stored on your device.

Network
If and when online features are introduced, we’ll describe what’s sent, why, and how it’s protected.

Your choices
You can contact us any time if you have questions about privacy.

Last updated
TBD`;

export const PrivacyPolicyModal = () => {
  return (
    <View className="flex-1 bg-surface-screen">
      <Stack.Screen
        options={{
          title: "Privacy Policy",
          headerTitleAlign: "left",
          headerRight: ({ tintColor }) => (
            <IconButton
              icon="close"
              tintColor={tintColor}
              accessibilityLabel="Close"
              onPress={() => {
                if (router.canGoBack()) router.back();
                else router.replace("/");
              }}
            />
          ),
        }}
      />

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-screen pb-10"
        showsVerticalScrollIndicator
      >
        <View className="rounded-card border border-border bg-surface px-card py-card">
          <Text className="text-sm font-sans text-text leading-6">
            {PRIVACY_POLICY_PLACEHOLDER}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

export default PrivacyPolicyModal;
