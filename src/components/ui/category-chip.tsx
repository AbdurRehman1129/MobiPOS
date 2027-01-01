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

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={[
        chipStyles.container,
        active && chipStyles.active,
        disabled && chipStyles.disabled,
        style,
      ]}
      {...otherProps}
    >
      <ThemedText
        variant="captionSmall"
        weight="medium"
        style={[
          chipStyles.label,
          active ? chipStyles.activeLabel : chipStyles.labelDefault,
          disabled && chipStyles.disabledLabel,
        ]}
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
  active: {
    backgroundColor: "#E0F2F1",
    borderColor: "#0F766E",
  },
  disabled: {
    opacity: 0.5,
    borderColor: "#E2E8F0",
    backgroundColor: "#F1F5F9",
  },
  label: { fontSize: 12 },
  labelDefault: { color: "#475569" },
  activeLabel: { color: "#0B5F56" },
  disabledLabel: { color: "#94A3B8" },
});
