/**
 * StatCard — premium metric card with an animated counter (Reanimated spring)
 * and an icon. Used on the dashboard for revenue, sales, profit, etc.
 */

import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { useEffect } from "react";

import { useTheme } from "@/hooks/use-theme";
import { BorderRadius, Motion, Spacing, Typography } from "@/theme/tokens";
import { hapticsSuccess } from "@/lib/haptics";

export interface StatCardProps {
  label: string;
  value: number | string;
  prefix?: string;
  suffix?: string;
  variant?: "brand" | "success" | "warning" | "error" | "info";
  icon?: React.ReactNode;
  trend?: { label: string; up: boolean };
  animateValue?: boolean;
}

const VARIANT_COLORS: Record<string, { background: string; text: string }> = {
  brand: { background: "#E0F2F1", text: "#0B5F56" },
  success: { background: "#ECFDF5", text: "#059669" },
  warning: { background: "#FFFBEB", text: "#B45309" },
  error: { background: "#FEF2F2", text: "#DC2626" },
  info: { background: "#EFF6FF", text: "#1D4ED8" },
};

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
  const config = VARIANT_COLORS[variant];

  const displayValue = useSharedValue(0);
  const prevValue = useSharedValue(0);

  useEffect(() => {
    const numeric = typeof value === "number" ? value : Number(String(value).replace(/[^0-9.-]/g, "")) || 0;
    prevValue.value = displayValue.value;
    if (animateValue) {
      displayValue.value = withSpring(numeric, Motion.springGentle, () => {
        hapticsSuccess();
      });
    } else {
      displayValue.value = numeric;
    }
  }, [value, animateValue]);

  const animatedValueStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + (displayValue.value - prevValue.value) * 0.02 }],
  }));

  const trendColor = trend?.up ? theme.colors.success : theme.colors.error;

  return (
    <View style={[cardStyles.container, { backgroundColor: config.background }]}>
      <View style={cardStyles.header}>
        {icon && <View style={cardStyles.iconWrapper}>{icon}</View>}
        {trend && (
          <View style={cardStyles.trendWrapper}>
            <View style={[cardStyles.trendDot, { backgroundColor: trendColor }]} />
            <Animated.Text style={[cardStyles.trendText, { color: trendColor }]}>
              {trend.up ? "↑" : "↓"} {trend.label}
            </Animated.Text>
          </View>
        )}
      </View>
      <View style={cardStyles.labelWrapper}>
        <Animated.Text style={[cardStyles.label, { color: theme.colors.textSecondary }]}>{label}</Animated.Text>
      </View>
      <Animated.Text style={[cardStyles.value, animatedValueStyle, { color: config.text }]}>
        {prefix}{Math.round(displayValue.value * 100) / 100}{suffix}
      </Animated.Text>
    </View>
  );
}

const cardStyles = StyleSheet.create({
  container: {
    borderRadius: BorderRadius.lg,
    padding: 16,
    minWidth: 150,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  iconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.6)",
    alignItems: "center",
    justifyContent: "center",
  },
  trendWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  trendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  trendText: {
    fontSize: 11,
    fontWeight: "700",
  },
  labelWrapper: { marginBottom: 4 },
  label: {
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  value: {
    ...Typography.money,
    fontSize: 22,
  },
});
