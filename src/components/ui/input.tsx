/**
 * Input — themed text field with label, error state, and optional leading icon.
 * 44px+ touch target; errors are descriptive (rendered by the caller).
 */

import { StyleSheet, TextInput, View, type TextInputProps, type ViewProps } from "react-native";

import { useTheme } from "@/hooks/use-theme";
import { ThemedText } from "@/components/ui/themed-text";
import { BorderRadius, Spacing } from "@/theme/tokens";

export type InputProps = TextInputProps & {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  containerStyle?: ViewProps["style"];
};

export function Input({
  label,
  error,
  icon,
  iconPosition = "left",
  style,
  containerStyle,
  ...props
}: InputProps) {
  const theme = useTheme();

  const hasError = !!error;

  const wrapperStyle = [
    inputStyles.wrapper,
    hasError
      ? { borderColor: theme.colors.error, backgroundColor: theme.colors.errorLight }
      : { borderColor: theme.colors.border, backgroundColor: theme.colors.surface },
    { borderWidth: 1, borderRadius: BorderRadius.md, paddingHorizontal: Spacing.md, minHeight: 48 },
    style,
  ];

  return (
    <View style={[{ gap: Spacing.xs, minWidth: 0, maxWidth: "100%" }, containerStyle]}>
      {label && (
        <ThemedText variant="label" color={theme.colors.textSecondary} style={inputStyles.label}>
          {label}
        </ThemedText>
      )}
      <View style={wrapperStyle}>
        {icon && iconPosition !== "right" && <View style={inputStyles.iconWrapper}>{icon}</View>}
        <TextInput
          accessibilityLabel={label}
          style={[
            inputStyles.input,
            { color: theme.colors.text },
            icon
              ? iconPosition === "right"
                ? inputStyles.inputWithRightIcon
                : inputStyles.inputWithIcon
              : undefined,
          ]}
          placeholderTextColor={theme.colors.textSecondary}
          {...(props as TextInputProps)}
        />
        {icon && iconPosition === "right" && <View style={inputStyles.iconWrapperRight}>{icon}</View>}
      </View>
      {hasError && (
        <ThemedText variant="caption" color={theme.colors.error} style={inputStyles.errorText}>
          {error}
        </ThemedText>
      )}
    </View>
  );
}

const inputStyles = StyleSheet.create({
  label: { fontWeight: "600" },
  wrapper: {
    flexDirection: "row",
    alignItems: "center",
  },
  input: {
    flex: 1,
    minHeight: 48,
    minWidth: 0,
    fontSize: 16,
  },
  inputWithIcon: { paddingLeft: Spacing.sm },
  inputWithRightIcon: { paddingRight: Spacing.sm },
  iconWrapper: { marginRight: Spacing.sm },
  iconWrapperRight: { marginLeft: Spacing.sm },
  errorText: { marginTop: 2 },
});
