import { StyleSheet, Text, View, type ViewProps } from "react-native";

import { useTheme } from "@/hooks/use-theme";

export type BadgeProps = ViewProps & {
  variant?: "default" | "success" | "warning" | "error" | "brand";
};

export function Badge({ variant = "default", style, children, ...otherProps }: BadgeProps) {
  const theme = useTheme();

  const configs: Record<string, { backgroundColor: string; color: string }> = {
    default: {
      backgroundColor: theme.colors.surfaceElevated,
      color: theme.colors.textSecondary,
    },
    success: {
      backgroundColor: theme.colors.successLight,
      color: theme.colors.success,
    },
    warning: {
      backgroundColor: theme.colors.warningLight,
      color: theme.colors.warning,
    },
    error: {
      backgroundColor: theme.colors.errorLight,
      color: theme.colors.error,
    },
    brand: {
      backgroundColor: theme.colors.brandSurface,
      color: theme.colors.brandText,
    },
  };

  const config = configs[variant];

  return (
    <View style={[styles.container, config, style]} {...otherProps}>
      <Text style={[styles.text, { color: config.color }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 9999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
});
