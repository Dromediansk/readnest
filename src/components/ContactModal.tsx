import { Alert, Modal, Pressable, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { cssInterop } from "nativewind";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";

const TailwindIonicons = cssInterop(Ionicons, { className: "style" });

const CONTACT_EMAIL = "info@bitloom.sk";
const CONTACT_WEB = "https://bitloom.sk";

type ContactModalProps = {
  visible: boolean;
  onClose: () => void;
};

const openEmail = async () => {
  const url = `mailto:${CONTACT_EMAIL}`;

  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert("Unable to open Email app", `\nEmail us at ${CONTACT_EMAIL}`);
  }
};

const openWebsite = async () => {
  try {
    await WebBrowser.openBrowserAsync(CONTACT_WEB, {
      createTask: true,
      useProxyActivity: true,
    });
  } catch {
    Alert.alert(
      "Unable to open link",
      `\nVisit ${CONTACT_WEB} in your browser`
    );
  }
};

export const ContactModal = ({ visible, onClose }: ContactModalProps) => {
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
        accessibilityLabel="Close contact modal"
      >
        <Pressable
          className="rounded-card border border-border bg-surface px-card py-card"
          onPress={(e) => e.stopPropagation()}
          accessibilityRole="none"
        >
          <View className="flex-row items-center justify-between gap-3">
            <Text className="flex-1 text-base font-sansSemibold text-brand">
              Contact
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

          <View className="mt-4 gap-4">
            <View>
              <Text className="text-xs font-sans text-text-muted">
                Developer
              </Text>
              <Text className="mt-0.5 text-sm font-sans text-text">
                Miroslav Pillár
              </Text>
            </View>

            <View>
              <Text className="text-xs font-sans text-text-muted">
                Company
              </Text>
              <Text className="mt-0.5 text-sm font-sans text-text">
                Bitloom s. r. o.
              </Text>
            </View>

            <View>
              <Text className="text-xs font-sans text-text-muted">Email</Text>
              <Pressable
                onPress={openEmail}
                accessibilityRole="link"
                accessibilityLabel={`Send email to ${CONTACT_EMAIL}`}
              >
                <Text className="mt-0.5 text-sm font-sans text-brand">
                  {CONTACT_EMAIL}
                </Text>
              </Pressable>
            </View>

            <View>
              <Text className="text-xs font-sans text-text-muted">Web</Text>
              <Pressable
                onPress={openWebsite}
                className="flex-row items-center"
                accessibilityRole="link"
                accessibilityLabel="Open bitloom.sk website"
              >
                <Text className="mt-0.5 text-sm font-sans text-brand">
                  bitloom.sk
                </Text>
                <TailwindIonicons
                  name="open-outline"
                  className="text-xs text-brand ml-1"
                />
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};
