import { StyleSheet, Text, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useTheme } from "@/hooks/use-theme";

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
      <View style={styles.header}>
        {icon != null && (
          <View style={[styles.icon, { backgroundColor: config.background }]}>
            {typeof icon === "string" || typeof icon === "number" ? (
              <Text style={styles.symbol}>{icon}</Text>
            ) : (
              icon
            )}
          </View>
        )}
        {trend && (
          <Text style={{ color: trend.up ? theme.colors.success : theme.colors.error, flexShrink: 1 }}>
            {trend.up ? "↑" : "↓"} {trend.label}
          </Text>
        )}
      </View>
      <Text style={[styles.label, { color: theme.colors.textSecondary }]}>{label}</Text>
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
    minWidth: 116,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  symbol: { fontSize: 18 },
  label: { fontSize: 13, fontWeight: "600", marginBottom: 4, flexGrow: 1 },
  value: { fontSize: 23, fontWeight: "800", fontVariant: ["tabular-nums"], letterSpacing: -0.5 },
});
