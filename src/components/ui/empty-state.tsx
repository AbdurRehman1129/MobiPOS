/**
 * EmptyState — consistent empty screen with illustration (emoji), title,
 * subtitle, and optional primary action.
 */

import { StyleSheet, type ViewProps } from "react-native";

import { AnimatedButton } from "@/components/ui/animated-button";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";
import { Spacing } from "@/theme/tokens";

export interface EmptyStateProps extends ViewProps {
  icon?: string;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  iconSize?: number;
}

export function EmptyState({
  icon = "📦",
  title,
  subtitle,
  actionLabel,
  onActionPress,
  iconSize = 36,
  style,
  ...otherProps
}: EmptyStateProps) {
  return (
    <ThemedView style={[emptyStyles.container, style]} {...otherProps}>
      <ThemedView style={emptyStyles.iconWrapper}>
        <ThemedText variant="body" style={{ fontSize: iconSize, lineHeight: iconSize + 10 }}>
          {icon}
        </ThemedText>
      </ThemedView>
      <ThemedText variant="body" weight="semibold" style={emptyStyles.title}>
        {title}
      </ThemedText>
      {subtitle && (
        <ThemedText variant="caption" color="textSecondary" style={emptyStyles.subtitle}>
          {subtitle}
        </ThemedText>
      )}
      {actionLabel && onActionPress && (
        <AnimatedButton
          variant="outline"
          size="md"
          onPress={onActionPress}
          style={[emptyStyles.action, { marginTop: Spacing.lg }]}
          haptic={false}
        >
          {actionLabel}
        </AnimatedButton>
      )}
    </ThemedView>
  );
}

const emptyStyles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 24,
    gap: 6,
  },
  iconWrapper: {
    marginBottom: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
  },
  action: {
    alignSelf: "center",
    minWidth: 140,
  },
});
