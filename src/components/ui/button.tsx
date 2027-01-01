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

  const labelColor = (() => {
    if (variant === "outline" || variant === "ghost") {
      return disabled ? theme.colors.textMuted : theme.colors.brand;
    }
    return theme.colors.inverse;
  })();

  const buttonVariants = {
    primary: { backgroundColor: theme.colors.brand },
    secondary: { backgroundColor: theme.colors.surfaceElevated },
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

  const accessibilityLabel =
    typeof children === "string" ? children : undefined;

  return (
    <Pressable
      disabled={disabled || loading}
      onPress={onPress}
      hitSlop={8}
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
        <ThemedText variant="bodySmall" color={theme.colors.textSecondary} style={buttonStyles.label}>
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
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  disabled: { opacity: 0.5 },
  label: { textAlign: "center" },
});
