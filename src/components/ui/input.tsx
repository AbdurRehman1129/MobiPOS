import { StyleSheet, TextInput, View, type TextInputProps, type ViewProps } from "react-native";

import { useTheme } from "@/hooks/use-theme";
import { ThemedText } from "@/components/ui/themed-text";
import { BorderRadius } from "@/theme/tokens";

export type InputProps = TextInputProps & {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
  containerStyle?: ViewProps["style"];
};

export function Input({
  label,
  error,
  icon,
  style,
  containerStyle,
  ...props
}: InputProps) {
  const theme = useTheme();

  const hasError = !!error;

  const wrapperStyle = [
    inputStyles.wrapper,
    hasError ? { borderColor: theme.colors.error, backgroundColor: theme.colors.errorLight } : {
      borderColor: theme.colors.border,
      backgroundColor: theme.colors.surface,
    },
    { borderWidth: 1, borderRadius: BorderRadius.md, paddingHorizontal: 12, minHeight: 48 },
    style,
  ];

  return (
    <View style={[{ gap: 6 }, containerStyle]}>
      {label && (
        <ThemedText variant="label" color={theme.colors.textSecondary} style={inputStyles.label}>
          {label}
        </ThemedText>
      )}
      <View style={wrapperStyle}>
        {icon && <View style={inputStyles.iconWrapper}>{icon}</View>}
        <TextInput
          style={[
            inputStyles.input,
            { color: theme.colors.text },
            icon ? inputStyles.inputWithIcon : undefined,
          ]}
          placeholderTextColor={theme.colors.textSecondary}
          {...(props as TextInputProps)}
        />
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
    height: 48,
  },
  inputWithIcon: { paddingLeft: 8 },
  iconWrapper: { marginRight: 8 },
  errorText: { marginTop: 2 },
});
