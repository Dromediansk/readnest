import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import { themeColors } from "@/utils/colors";

export type ToastOptions = {
  message: string;
  onAction?: () => void;
  durationMs?: number;
};

type ToastState = {
  id: number;
  message: string;
  onAction?: () => void;
  durationMs: number;
};

type ToastContextValue = {
  show: (options: ToastOptions) => void;
  hide: () => void;
};

type ToastProps = {
  toast: ToastState;
  onDismiss: () => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const DEFAULT_DURATION_MS = 5500;
const ANIMATION_MS = 180;
// Clears the header, so its buttons can still be tapped. At the bottom it would
// cover the review buttons on Today.
const TOP_OFFSET = 72;
const HIDDEN_Y = -16;

export const useToast = (): ToastContextValue => {
  const value = useContext(ToastContext);
  if (!value) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return value;
};

const Toast = ({ toast, onDismiss }: ToastProps) => {
  const insets = useSafeAreaInsets();

  const [translateY] = useState(() => new Animated.Value(HIDDEN_Y));
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: ANIMATION_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: ANIMATION_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacity, translateY, toast.id]);

  const hideAnimated = useCallback(
    (after?: () => void) => {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 0,
          duration: ANIMATION_MS,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: HIDDEN_Y,
          duration: ANIMATION_MS,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (!finished) return;
        after?.();
      });
    },
    [opacity, translateY],
  );

  const handlePress = () => {
    if (toast.onAction) {
      toast.onAction();
    }
    hideAnimated(onDismiss);
  };

  const handleDismiss = () => {
    hideAnimated(onDismiss);
  };

  const containerStyle: Animated.WithAnimatedValue<StyleProp<ViewStyle>> = {
    position: "absolute",
    left: 16,
    right: 16,
    top: (insets.top ?? 0) + TOP_OFFSET,
    transform: [{ translateY }],
    opacity,
  };

  const cardStyle: StyleProp<ViewStyle> = {
    backgroundColor: themeColors.info.bg,
    borderColor: themeColors.info.border,
    borderWidth: 1,
    ...(Platform.OS === "android"
      ? { elevation: 10 }
      : {
          shadowColor: "#000",
          shadowOpacity: 0.28,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 8 },
        }),
  };

  return (
    <View
      pointerEvents="box-none"
      className="absolute left-0 right-0 top-0 bottom-0"
    >
      <Animated.View testID="toast-container" style={containerStyle}>
        <Pressable
          onPress={handlePress}
          className="rounded-card px-card py-4"
          style={cardStyle}
          accessibilityRole="button"
          accessibilityLabel={toast.message}
        >
          <View className="flex-row items-center gap-4">
            <MaterialCommunityIcons
              name="lightbulb-on"
              size={30}
              color={themeColors.info.text}
            />

            <Text
              className="flex-1 text-base font-sansSemibold"
              style={{ color: themeColors.info.text }}
              numberOfLines={3}
            >
              {toast.message}
            </Text>

            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                handleDismiss();
              }}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Dismiss notification"
            >
              <Ionicons name="close" size={20} color={themeColors.info.text} />
            </Pressable>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
};

export const ToastProvider = ({ children }: PropsWithChildren) => {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idRef = useRef(0);

  const hide = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setToast(null);
  }, []);

  const show = useCallback((options: ToastOptions) => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const durationMs = options.durationMs ?? DEFAULT_DURATION_MS;
    const next: ToastState = {
      id: ++idRef.current,
      message: options.message,
      onAction: options.onAction,
      durationMs,
    };

    setToast(next);

    timerRef.current = setTimeout(() => {
      setToast(null);
      timerRef.current = null;
    }, durationMs);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const value = useMemo(() => ({ show, hide }), [show, hide]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast ? <Toast toast={toast} onDismiss={hide} /> : null}
    </ToastContext.Provider>
  );
};
