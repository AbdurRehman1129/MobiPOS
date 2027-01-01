/**
 * EmptyState — consistent empty screen with an optional symbol illustration,
 * title, subtitle, and optional primary action. No emoji — pass a symbol from
 * the Icons token set (e.g. Icons.warning, Icons.info) when an illustration is
 * wanted.
 */

import { StyleSheet, type ViewProps } from "react-native";

import { AnimatedButton } from "@/components/ui/animated-button";
import { Icon } from "@/components/ui/icon";
import { ThemedText } from "@/components/ui/themed-text";
import { ThemedView } from "@/components/ui/themed-view";
import { Spacing, type IconName } from "@/theme/tokens";

export interface EmptyStateProps extends ViewProps {
  icon?: IconName;
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  iconSize?: number;
}

export function EmptyState({
  icon,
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
      {icon && (
        <ThemedView style={emptyStyles.iconWrapper}>
          <Icon name={icon} size={iconSize} color="textMuted" />
        </ThemedView>
      )}
      <ThemedText variant="heading" weight="semibold" style={emptyStyles.title}>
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
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.xxl,
    gap: Spacing.sm,
  },
  iconWrapper: {
    marginBottom: Spacing.sm,
  },
  title: {
    textAlign: "center",
    marginBottom: Spacing.sm,
  },
  subtitle: {
    textAlign: "center",
  },
  action: {
    alignSelf: "center",
    minWidth: 140,
  },
});
