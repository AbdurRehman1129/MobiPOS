/**
 * CategoryChip — selectable category filter chip with active state.
 */

import { Pressable, StyleSheet, type ViewProps } from "react-native";

import { ThemedText } from "@/components/ui/themed-text";
import { useTheme } from "@/hooks/use-theme";
import { BorderRadius } from "@/theme/tokens";

export interface CategoryChipProps extends ViewProps {
  label: string;
  active: boolean;
  onPress: () => void;
  disabled?: boolean;
}

export function CategoryChip({ label, active, onPress, disabled, style, ...otherProps }: CategoryChipProps) {
  const theme = useTheme();

  const borderColor = active
    ? theme.colors.brand
    : disabled
      ? theme.colors.borderLight
      : theme.colors.border;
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
      <ThemedText
        variant="captionSmall"
        weight="medium"
        style={[chipStyles.label, { color: labelColor }]}
      >
        {label}
      </ThemedText>
    </Pressable>
  );
}

const chipStyles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
    minHeight: 32,
    justifyContent: "center",
    alignSelf: "flex-start",
  },
  label: { fontSize: 12 },
});
