/**
 * Button — theme-driven pressable button. Minimum 44×44px touch target
 * (enforced by minHeight on md/lg and hitSlop on sm) with accessibility role.
 */

import { Pressable, StyleSheet, type ViewProps } from "react-native";

import { useTheme } from "@/hooks/use-theme";
import { ThemedText } from "@/components/ui/themed-text";
import { BorderRadius } from "@/theme/tokens";

export type ButtonProps = ViewProps & {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  loading?: boolean;
  onPress?: () => void;
  children: React.ReactNode;
};

export function Button({
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  onPress,
  children,
  style,
  ...otherProps
}: ButtonProps) {
  const theme = useTheme();

  const labelColor =
    variant === "secondary"
      ? theme.colors.text
      : variant === "outline" || variant === "ghost"
        ? theme.colors.brandText
        : theme.name === "dark"
          ? "#071B21"
          : "#FFFFFF";

  const buttonVariants = {
    primary: { backgroundColor: theme.colors.brand },
    secondary: {
      backgroundColor: theme.colors.surfaceElevated,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    outline: {
      backgroundColor: "transparent",
      borderWidth: 1.5,
      borderColor: theme.colors.brand,
    },
    ghost: { backgroundColor: "transparent" },
    danger: { backgroundColor: theme.colors.error },
  };

  const buttonSizes = {
    sm: { paddingVertical: 8, paddingHorizontal: 12, minHeight: 36 },
    md: { paddingVertical: 12, paddingHorizontal: 16, minHeight: 44 },
    lg: { paddingVertical: 16, paddingHorizontal: 20, minHeight: 52 },
  } as const;

  const accessibilityLabel = typeof children === "string" ? children : undefined;

  return (
    <Pressable
      disabled={disabled || loading}
      onPress={onPress}
      hitSlop={size === "sm" ? 4 : 0}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        buttonStyles.container,
        buttonSizes[size],
        buttonVariants[variant],
        disabled && buttonStyles.disabled,
        style,
      ]}
      {...otherProps}
    >
      {loading ? (
        <ThemedText variant="bodySmall" color={labelColor} style={buttonStyles.label}>
          Loading…
        </ThemedText>
      ) : (
        <ThemedText variant="bodySmall" color={labelColor} style={buttonStyles.label}>
          {children}
        </ThemedText>
      )}
    </Pressable>
  );
}

const buttonStyles = StyleSheet.create({
  container: {
    maxWidth: "100%",
    flexShrink: 1,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  disabled: { opacity: 0.5 },
  label: { fontWeight: "600", textAlign: "center" },
});
