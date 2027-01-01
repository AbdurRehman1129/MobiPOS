/**
 * StatCard — presents one real metric with a single accent tint. No emoji
 * bubbles; the optional icon is a symbol from the Icons token set.
 */

import { StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useTheme } from "@/hooks/use-theme";
import { ThemedText } from "@/components/ui/themed-text";
import { Icon } from "@/components/ui/icon";
import { BorderRadius, Spacing, Typography, type IconName } from "@/theme/tokens";

export interface StatCardProps {
  label: string;
  value: number | string;
  prefix?: string;
  suffix?: string;
  variant?: "brand" | "success" | "warning" | "error" | "info";
  icon?: IconName;
  trend?: { label: string; up: boolean };
  animateValue?: boolean;
}

export function StatCard({
  label,
  value,
  prefix = "",
  suffix = "",
  variant = "brand",
  icon,
  trend,
  animateValue = true,
}: StatCardProps) {
  const theme = useTheme();

  const configs: Record<string, { background: string; text: string }> = {
    brand: { background: theme.colors.brandSurface, text: theme.colors.brandText },
    success: { background: theme.colors.successLight, text: theme.colors.success },
    warning: { background: theme.colors.warningLight, text: theme.colors.warning },
    error: { background: theme.colors.errorLight, text: theme.colors.error },
    info: { background: theme.colors.brandSurface, text: theme.colors.brandText },
  };

  const config = configs[variant];

  return (
    <View style={[styles.card, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <View style={[styles.header, { marginBottom: Spacing.sm }]}>
        {icon != null && (
          <View style={[styles.icon, { backgroundColor: config.background }]}>
            <Icon name={icon} size={20} color={config.text} />
          </View>
        )}
        {trend && (
          <ThemedText
            variant="captionSmall"
            weight="medium"
            style={[styles.trend, { color: trend.up ? theme.colors.success : theme.colors.error }]}
          >
            {trend.up ? "↑" : "↓"} {trend.label}
          </ThemedText>
        )}
      </View>
      <ThemedText variant="caption" weight="medium" color={theme.colors.textSecondary} style={styles.label}>
        {label}
      </ThemedText>
      <Animated.Text
        entering={animateValue ? FadeIn.duration(180) : undefined}
        adjustsFontSizeToFit
        numberOfLines={1}
        style={[styles.value, { color: config.text }]}
      >
        {prefix}
        {value}
        {suffix}
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexBasis: "46%",
    flexGrow: 1,
    minWidth: 112,
    flexShrink: 1,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    padding: Spacing.md,
  },
  header: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  icon: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
  },
  trend: { flexShrink: 1 },
  label: { marginBottom: Spacing.xs },
  value: {
    ...Typography.money,
    fontVariant: ["tabular-nums"],
  },
});
