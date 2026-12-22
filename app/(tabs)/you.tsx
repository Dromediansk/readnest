import { useCallback, useMemo, useState } from "react";
import { Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import * as WebBrowser from "expo-web-browser";
import * as Application from "expo-application";
import { Ionicons } from "@expo/vector-icons";
import { cssInterop } from "nativewind";
import { router } from "expo-router";

import { themeColors } from "@/utils/colors";
import { ContactModal } from "@/components/ContactModal";
import { AboutModal } from "@/components/AboutModal";
import { ReadingSummary } from "@/components/ReadingSummary";
import { ReminderSettings } from "@/components/ReminderSettings";
import { useToast } from "@/components/shared/Toast";
import { exportData, importData } from "@/utils/backup";
import { getErrorMessage } from "@/utils/helpers";

const TailwindIonicons = cssInterop(Ionicons, { className: "style" });

type MenuRowProps = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress: () => void;
  accessibilityLabel: string;
  highlighted?: boolean;
  isLast?: boolean;
  disabled?: boolean;
};

const MenuRow = ({
  icon,
  title,
  subtitle,
  onPress,
  accessibilityLabel,
  highlighted,
  isLast,
  disabled,
}: MenuRowProps) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    className={`flex-row items-center px-card py-3 ${!isLast ? "border-b border-border" : ""} ${disabled ? "opacity-60" : ""}`}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    accessibilityState={{ disabled: !!disabled }}
    hitSlop={4}
  >
    <View
      className={`h-9 w-9 items-center justify-center rounded-control mr-3 ${
        highlighted ? "bg-brand" : "bg-brand-subtle"
      }`}
    >
      <TailwindIonicons
        name={icon}
        size={20}
        className={highlighted ? "text-text-inverse" : "text-brand"}
      />
    </View>

    <View className="flex-1">
      <Text className="text-base font-sansSemibold text-text">{title}</Text>
      {subtitle ? (
        <Text
          className="mt-0.5 text-sm font-sans text-text-muted"
          numberOfLines={1}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>

    <Ionicons name="chevron-forward" size={18} color={themeColors.text.muted} />
  </Pressable>
);

export const YouTabScreen = () => {
  const [aboutVisible, setAboutVisible] = useState(false);
  const [contactVisible, setContactVisible] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const { show } = useToast();

  const handleExport = useCallback(async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await exportData();
      show({ message: "Backup exported successfully!" });
    } catch (error) {
      Alert.alert(
        "Export Failed",
        getErrorMessage(error, "Something went wrong while exporting."),
      );
    } finally {
      setIsExporting(false);
    }
  }, [isExporting, show]);

  const handleImport = useCallback(async () => {
    if (isImporting) return;
    setIsImporting(true);
    try {
      const result = await importData();
      if (!result.success) {
        if (result.cancelled) return;
        Alert.alert("Import Failed", result.error);
        return;
      }
      if (result.mode === "replace") {
        show({
          message: `Imported ${result.bookCount} books and ${result.insightCount} ideas.`,
        });
      } else {
        show({
          message: `Merged ${result.booksAdded} new books and ${result.insightsAdded} new ideas.`,
        });
      }
    } catch (error) {
      Alert.alert(
        "Import Failed",
        getErrorMessage(error, "Something went wrong while importing."),
      );
    } finally {
      setIsImporting(false);
    }
  }, [isImporting, show]);

  const { appName, versionLabel } = useMemo(() => {
    const name = Application.applicationName ?? "Readnest";
    const version = Application.nativeApplicationVersion;
    const build = Application.nativeBuildVersion;

    const label = (() => {
      if (version && build && __DEV__) return `v${version} (${build})`;
      if (version) return `v${version}`;
      return "";
    })();

    return { appName: name, versionLabel: label };
  }, []);

  const openDonation = async () => {
    const url = "https://buymeacoffee.com/miro_pll";

    try {
      await WebBrowser.openBrowserAsync(url, {
        createTask: true,
        useProxyActivity: true,
      });
    } catch {
      Alert.alert("Unable to open link", `\nVisit ${url} in your browser`);
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-surface-screen"
      contentContainerClassName="px-4 pt-screen pb-8"
    >
      <View className="mb-6 flex-row items-center rounded-card border border-border bg-surface px-card py-card">
        <Image
          source={require("../../assets/icon.png")}
          style={{ width: 40, height: 40 }}
          className="rounded-control"
          resizeMode="contain"
          accessibilityLabel="Readnest app icon"
        />
        <Text className="ml-3 flex-1 text-base font-sansSemibold text-text">
          {appName}
        </Text>
        {versionLabel ? (
          <Text className="text-sm font-sans text-text-muted">
            {versionLabel}
          </Text>
        ) : null}
      </View>

      <View className="mb-6 overflow-hidden rounded-card border border-border bg-surface">
        <ReadingSummary />
        <View className="border-t border-border">
          <MenuRow
            icon="time-outline"
            title="Recent activity"
            onPress={() => router.push("/recent-activity")}
            accessibilityLabel="Recent activity"
            isLast
          />
        </View>
      </View>

      <Text className="mb-2 ml-1 text-xs font-sansSemibold uppercase text-text-muted">
        Reminder
      </Text>
      <View className="mb-6">
        <ReminderSettings />
      </View>

      <Text className="mb-2 ml-1 text-xs font-sansSemibold uppercase text-text-muted">
        Data
      </Text>
      <View className="mb-6 overflow-hidden rounded-card border border-border bg-surface">
        <MenuRow
          icon="cloud-upload-outline"
          title={isExporting ? "Exporting..." : "Export"}
          subtitle="Save a backup of your library"
          onPress={handleExport}
          accessibilityLabel="Export library backup"
          disabled={isExporting}
        />
        <MenuRow
          icon="cloud-download-outline"
          title={isImporting ? "Importing..." : "Import"}
          subtitle="Restore from a backup file"
          onPress={handleImport}
          accessibilityLabel="Import library backup"
          disabled={isImporting}
          isLast
        />
      </View>

      <View className="overflow-hidden rounded-card border border-border bg-surface">
        <MenuRow
          icon="heart-outline"
          title="Support the Developer"
          subtitle="Buy Miroslav a coffee ☕"
          onPress={openDonation}
          accessibilityLabel="Support the developer"
        />
        <MenuRow
          icon="mail-outline"
          title="Contact"
          subtitle="Feedback & inquiries"
          onPress={() => setContactVisible(true)}
          accessibilityLabel="View contact information"
        />
        <MenuRow
          icon="shield-checkmark-outline"
          title="Privacy Policy"
          onPress={() => router.push("/privacy-policy")}
          accessibilityLabel="View privacy policy"
        />
        <MenuRow
          icon="information-circle-outline"
          title="About"
          onPress={() => setAboutVisible(true)}
          accessibilityLabel="View app information"
          isLast
        />
      </View>

      <Text className="mt-8 text-center text-xs font-sans text-text-placeholder">
        Made with care by Bitloom
      </Text>

      <AboutModal
        visible={aboutVisible}
        onClose={() => setAboutVisible(false)}
      />
      <ContactModal
        visible={contactVisible}
        onClose={() => setContactVisible(false)}
      />
    </ScrollView>
  );
};

export default YouTabScreen;
