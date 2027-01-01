import { View, type ViewProps } from "react-native";

import { useTheme } from "@/hooks/use-theme";
import { BorderRadius, Elevation, Spacing } from "@/theme/tokens";

export type CardProps = ViewProps & {
  elevated?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
};

export function Card({ elevated = false, padding = "md", style, children, ...otherProps }: CardProps) {
  const theme = useTheme();

  const paddings = {
    none: { padding: 0 },
    sm: { padding: Spacing.md },
    md: { padding: Spacing.lg },
    lg: { padding: Spacing.xxl },
  } as const;

  const baseStyle = {
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  };

  const elevatedStyle = elevated
    ? {
        ...Elevation.md,
        borderColor: theme.colors.border,
      }
    : {};

  return (
    <View
      style={[
        baseStyle,
        elevatedStyle,
        paddings[padding],
        style,
      ]}
      {...otherProps}
    >
      {children}
    </View>
  );
}
