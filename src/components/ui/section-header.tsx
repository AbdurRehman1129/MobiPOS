/**
 * SectionHeader — consistent section title with optional action (view all, etc.).
 */

import { StyleSheet, View, type ViewProps } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { useTheme } from "@/hooks/use-theme";
import { Spacing, Typography } from "@/theme/tokens";

export interface SectionHeaderProps extends ViewProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  actionLabel?: string;
  onActionPress?: () => void;
}

export function SectionHeader({
  title,
  subtitle,
  action,
  actionLabel,
  onActionPress,
  style,
  ...otherProps
}: SectionHeaderProps) {
  const theme = useTheme();

  return (
    <View style={[headerStyles.container, style]} {...otherProps}>
      <View style={headerStyles.content}>
        <ThemedText variant="body" weight="semibold" style={headerStyles.title}>
          {title}
        </ThemedText>
        {subtitle && (
          <ThemedText
            variant="captionSmall"
            color={theme.colors.textMuted}
            style={headerStyles.subtitle}
          >
            {subtitle}
          </ThemedText>
        )}
      </View>
      <View style={headerStyles.actions}>
        {actionLabel && onActionPress ? (
          <ThemedText
            accessibilityRole="button"
            onPress={onActionPress}
            variant="caption"
            weight="medium"
            color={theme.colors.brand}
            style={headerStyles.actionLabel}
          >
            {actionLabel}
          </ThemedText>
        ) : null}
        {action}
      </View>
    </View>
  );
}

const headerStyles = StyleSheet.create({
  container: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  content: { flex: 1 },
  title: { ...Typography.h2, marginBottom: Spacing.xs },
  subtitle: {},
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  actionLabel: { paddingVertical: 8, paddingHorizontal: 4 },
});
