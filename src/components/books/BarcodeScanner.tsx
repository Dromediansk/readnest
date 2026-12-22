import { useRef } from "react";
import { Text, View } from "react-native";
import { CameraView } from "expo-camera";

import { IconButton } from "@/components/shared/IconButton";
import { OpenSettingsButton } from "@/components/shared/OpenSettingsButton";
import { isBookBarcode } from "@/utils/bookLookup";
import { themeColors } from "@/utils/colors";
import { useCameraAccess } from "@/utils/useCameraAccess";

type BarcodeScannerProps = {
  onScan: (isbn: string) => void;
  onClose: () => void;
};

export const BarcodeScanner = ({ onScan, onClose }: BarcodeScannerProps) => {
  const access = useCameraAccess();
  // The camera reports the same barcode many times a second.
  const isDone = useRef(false);

  const handleBarcode = ({ data }: { data: string }) => {
    if (isDone.current || !isBookBarcode(data)) return;
    isDone.current = true;
    onScan(data);
  };

  if (access !== "granted") {
    return (
      <View className="flex-1 items-center justify-center gap-4 px-screen">
        {access === "denied" ? (
          <>
            <Text className="text-center text-base font-sans text-text">
              Readnest needs the camera to scan a barcode. You can allow it in
              settings, or type the title instead.
            </Text>
            <OpenSettingsButton />
          </>
        ) : null}
        <IconButton
          icon="close"
          accessibilityLabel="Close scanner"
          onPress={onClose}
        />
      </View>
    );
  }

  return (
    <View className="flex-1 overflow-hidden rounded-card">
      <CameraView
        style={{ flex: 1 }}
        barcodeScannerSettings={{ barcodeTypes: ["ean13"] }}
        onBarcodeScanned={handleBarcode}
      />
      <View
        pointerEvents="none"
        className="absolute left-8 right-8 top-1/3 h-32 rounded-card border-2 border-white"
      />
      <View className="absolute bottom-0 left-0 right-0 items-center gap-3 bg-black/60 px-card py-card">
        <Text className="text-center text-base font-sansMedium text-text-inverse">
          Point at the barcode on the back cover
        </Text>
        <IconButton
          icon="close"
          tintColor={themeColors.text.inverse}
          accessibilityLabel="Close scanner"
          onPress={onClose}
        />
      </View>
    </View>
  );
};
