/**
 * PremiumCard — a polished card with elevation, border, and optional hover press
 * feedback. Use as the base container for content sections.
 */

import { StyleSheet, View, type ViewProps } from "react-native";

import { useTheme } from "@/hooks/use-theme";
import { BorderRadius, Elevation, Spacing } from "@/theme/tokens";

export type PremiumCardProps = ViewProps & {
  elevated?: boolean;
  padding?: "none" | "sm" | "md" | "lg" | "xl";
  bordered?: boolean;
};

const PADDING: Record<string, number> = {
  none: 0,
  sm: Spacing.md,
  md: Spacing.lg,
  lg: Spacing.xxl,
  xl: Spacing.xxxl,
};

export function PremiumCard({
  elevated = false,
  padding = "md",
  bordered = true,
  style,
  children,
  ...otherProps
}: PremiumCardProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        premiumCardStyles.container,
        bordered
          ? {
              borderWidth: 1,
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.surface,
            }
          : null,
        elevated && Elevation.md,
        PADDING[padding] != null && { padding: PADDING[padding] },
        style,
      ]}
      {...otherProps}
    >
      {children}
    </View>
  );
}

const premiumCardStyles = StyleSheet.create({
  container: {
    borderRadius: BorderRadius.lg,
  },
});
