/**
 * AnimatedButton — premium pressable button with Reanimated spring feedback
 * and optional haptics. Use this for all primary CTAs across the app.
 * Minimum 44×44px touch target (md/lg by minHeight, sm via hitSlop).
 */

import { Pressable, StyleSheet, type ViewProps } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { useTheme } from "@/hooks/use-theme";
import { ThemedText } from "@/components/ui/themed-text";
import { BorderRadius, Motion } from "@/theme/tokens";
import { hapticsLight } from "@/lib/haptics";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export type AnimatedButtonProps = ViewProps & {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  loading?: boolean;
  onPress?: () => void;
  children?: React.ReactNode;
  haptic?: boolean;
};

const SIZE_CONFIG: Record<string, { paddingVertical: number; paddingHorizontal: number; minHeight: number }> =
  {
    sm: { paddingVertical: 8, paddingHorizontal: 12, minHeight: 36 },
    md: { paddingVertical: 12, paddingHorizontal: 16, minHeight: 44 },
    lg: { paddingVertical: 16, paddingHorizontal: 20, minHeight: 52 },
  };

const VARIANT_STYLES: Record<string, (theme: ReturnType<typeof useTheme>) => object> = {
  primary: (theme) => ({ backgroundColor: theme.colors.brand }),
  secondary: (theme) => ({
    backgroundColor: theme.colors.surfaceElevated,
    borderWidth: 1,
    borderColor: theme.colors.border,
  }),
  outline: (theme) => ({
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: theme.colors.brand,
  }),
  ghost: (theme) => ({ backgroundColor: "transparent" }),
  danger: (theme) => ({ backgroundColor: theme.colors.error }),
};

export function AnimatedButton({
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  onPress,
  children,
  style,
  haptic = true,
  ...otherProps
}: AnimatedButtonProps) {
  const theme = useTheme();

  const pressed = useSharedValue(1);

  const handlePressIn = () => {
    if (disabled || loading) return;
    pressed.value = withSpring(0.92, Motion.springQuick);
  };

  const handlePressOut = () => {
    if (disabled || loading) return;
    pressed.value = withSpring(1, Motion.springQuick);
  };

  const handlePress = () => {
    if (disabled || loading) return;
    if (haptic) hapticsLight();
    onPress?.();
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressed.value }],
  }));

  const labelColor =
    variant === "secondary"
      ? theme.colors.text
      : variant === "outline" || variant === "ghost"
        ? theme.colors.brandText
        : theme.name === "dark"
          ? "#071B21"
          : "#FFFFFF";

  const sizeConfig = SIZE_CONFIG[size];
  const variantStyle = VARIANT_STYLES[variant]
    ? VARIANT_STYLES[variant](theme)
    : VARIANT_STYLES.primary(theme);

  const accessibilityLabel = typeof children === "string" ? children : undefined;

  return (
    <AnimatedPressable
      disabled={disabled || loading}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      hitSlop={size === "sm" ? 4 : 0}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={[
        buttonStyles.container,
        sizeConfig,
        variantStyle,
        disabled && buttonStyles.disabled,
        style,
        animatedStyle,
      ]}
      {...otherProps}
    >
      {!loading && typeof children !== "string" && typeof children !== "number" ? (
        children
      ) : (
        <ThemedText variant="bodySmall" weight="semibold" style={buttonStyles.label} color={labelColor}>
          {loading ? "Loading…" : children}
        </ThemedText>
      )}
    </AnimatedPressable>
  );
}

const buttonStyles = StyleSheet.create({
  container: {
    maxWidth: "100%",
    flexShrink: 1,
    borderRadius: BorderRadius.md,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  disabled: { opacity: 0.75 },
  label: { fontWeight: "600", textAlign: "center" },
});
