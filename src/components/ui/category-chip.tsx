/**
 * CategoryChip — selectable category filter chip with active state.
 * 44x44px touch target; active state uses brand tint (color + text, never color alone).
 */

import { Pressable, StyleSheet, type ViewProps } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { useTheme } from "@/hooks/use-theme";
import { BorderRadius, Spacing } from "@/theme/tokens";

export interface CategoryChipProps extends ViewProps {
  label: string;
  active: boolean;
  onPress: () => void;
  disabled?: boolean;
}

export function CategoryChip({ label, active, onPress, disabled, style, ...otherProps }: CategoryChipProps) {
  const theme = useTheme();

  const borderColor = active ? theme.colors.brand : disabled ? theme.colors.borderLight : theme.colors.border;
  const backgroundColor = active
    ? theme.colors.brandSurface
    : disabled
      ? theme.colors.surfaceDisabled
      : theme.colors.surface;
  const labelColor = active
    ? theme.colors.brandText
    : disabled
      ? theme.colors.textMuted
      : theme.colors.textSecondary;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={2}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled }}
      style={[
        chipStyles.container,
        {
          borderColor,
          backgroundColor,
          ...(disabled && { opacity: 0.6 }),
        },
        style,
      ]}
      {...otherProps}
    >
      <ThemedText variant="caption" weight="medium" style={[chipStyles.label, { color: labelColor }]}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const chipStyles = StyleSheet.create({
  container: {
    maxWidth: "100%",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
    minHeight: 44,
    justifyContent: "center",
    alignSelf: "flex-start",
  },
  label: {},
});
