import { StyleSheet, Text, View, type ViewProps } from "react-native";

export type BadgeProps = ViewProps & {
  variant?: "default" | "success" | "warning" | "error" | "brand";
};

export function Badge({ variant = "default", style, children, ...otherProps }: BadgeProps) {
  const configs: Record<string, { backgroundColor: string; color: string }> = {
    default: { backgroundColor: "#F1F5F9", color: "#475569" },
    success: { backgroundColor: "#ECFDF5", color: "#059669" },
    warning: { backgroundColor: "#FFFBEB", color: "#B45309" },
    error: { backgroundColor: "#FEF2F2", color: "#DC2626" },
    brand: { backgroundColor: "#E0F2F1", color: "#0B5F56" },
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
