import { useEffect } from "react";
import { useCameraPermissions } from "expo-camera";

export type CameraAccess = "pending" | "granted" | "denied";

/** Asks for the camera the first time a screen needs it. */
export const useCameraAccess = (): CameraAccess => {
  const [permission, requestPermission] = useCameraPermissions();
  const shouldAsk = permission?.status === "undetermined";

  useEffect(() => {
    if (shouldAsk) requestPermission();
  }, [shouldAsk, requestPermission]);

  if (permission?.granted) return "granted";
  return !permission || shouldAsk ? "pending" : "denied";
};
