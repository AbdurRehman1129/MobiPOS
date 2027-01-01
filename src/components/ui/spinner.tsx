import { ActivityIndicator, StyleSheet, View, type ViewProps } from "react-native";

import { useTheme } from "@/hooks/use-theme";

export type SpinnerProps = ViewProps & {
  size?: "sm" | "md" | "lg";
  color?: string;
};

export function Spinner({ size = "md", color, style, ...otherProps }: SpinnerProps) {
  const theme = useTheme();

  const sizes = { sm: 24, md: 36, lg: 48 } as const;

  return (
    <View
      style={[styles.container, { width: sizes[size], height: sizes[size] }, style]}
      {...otherProps}
    >
      <ActivityIndicator size={size === "lg" ? "large" : "small"} color={color ?? theme.colors.brand} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
});
