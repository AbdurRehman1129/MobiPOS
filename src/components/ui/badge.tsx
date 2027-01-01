/**
 * Badge — small status label. Token-driven type and spacing; never pill-everything.
 */

import { StyleSheet, View, type ViewProps } from "react-native";

import { useTheme } from "@/hooks/use-theme";
import { ThemedText } from "@/components/ui/themed-text";
import { BorderRadius, Spacing } from "@/theme/tokens";

export type BadgeProps = ViewProps & {
  variant?: "default" | "success" | "warning" | "error" | "brand";
};

export function Badge({ variant = "default", style, children, ...otherProps }: BadgeProps) {
  const theme = useTheme();

  const configs: Record<string, { backgroundColor: string; color: string }> = {
    default: {
      backgroundColor: theme.colors.surfaceElevated,
      color: "textSecondary",
    },
    success: {
      backgroundColor: theme.colors.successLight,
      color: "success",
    },
    warning: {
      backgroundColor: theme.colors.warningLight,
      color: "warning",
    },
    error: {
      backgroundColor: theme.colors.errorLight,
      color: "error",
    },
    brand: {
      backgroundColor: theme.colors.brandSurface,
      color: "brandText",
    },
  };

  const config = configs[variant];

  return (
    <View style={[badgeStyles.container, { backgroundColor: config.backgroundColor }, style]} {...otherProps}>
      <ThemedText variant="label" weight="medium" color={config.color} style={badgeStyles.text}>
        {children}
      </ThemedText>
    </View>
  );
}

const badgeStyles = StyleSheet.create({
  container: {
    maxWidth: "100%",
    flexShrink: 1,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    textAlign: "center",
  },
});
