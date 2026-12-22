import { Pressable, Text, type PressableProps } from "react-native";

type PrimaryButtonProps = Pick<
  PressableProps,
  "onPress" | "accessibilityHint" | "hitSlop"
> & {
  label: string;
  /** Only needed when it should be read differently from the label. */
  accessibilityLabel?: string;
  disabled?: boolean;
  /** Padding and margins. */
  className: string;
};

export const PrimaryButton = ({
  label,
  accessibilityLabel = label,
  disabled = false,
  className,
  ...rest
}: PrimaryButtonProps) => (
  <Pressable
    {...rest}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityLabel={accessibilityLabel}
    accessibilityState={{ disabled }}
    className={`rounded-control bg-brand ${className} ${disabled ? "opacity-40" : ""}`}
  >
    <Text className="text-center text-base font-sansSemibold text-text-inverse">
      {label}
    </Text>
  </Pressable>
);
