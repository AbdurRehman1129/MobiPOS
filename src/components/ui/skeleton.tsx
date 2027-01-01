/**
 * Skeleton — shimmering placeholder for loading states. Keeps layout stable
 * while content fetches. Uses Reanimated for a smooth pulse.
 */

import { StyleSheet, type ViewProps } from "react-native";
import Animated, { useAnimatedStyle, withRepeat, withTiming } from "react-native-reanimated";

import { useTheme } from "@/hooks/use-theme";
import { BorderRadius, Spacing } from "@/theme/tokens";

export interface SkeletonProps extends ViewProps {
  width?: number | string;
  height?: number;
  borderRadius?: number;
}

export function Skeleton({ width, height = Spacing.lg, borderRadius = BorderRadius.sm, style, ...otherProps }: SkeletonProps) {
  const theme = useTheme();

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: withRepeat(withTiming(1, { duration: 900 }), -1, true),
  }));

  return (
    <Animated.View
      style={[
        skeletonStyles.container,
        { width, height, borderRadius, backgroundColor: theme.colors.surfaceElevated },
        animatedStyle,
        style,
      ]}
      {...otherProps}
    />
  );
}

const skeletonStyles = StyleSheet.create({
  container: {
    overflow: "hidden",
  },
});
