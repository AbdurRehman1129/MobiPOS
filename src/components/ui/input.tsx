import { StyleSheet, TextInput, View, type TextInputProps, type ViewProps } from "react-native";

import { useTheme } from "@/hooks/use-theme";
import { ThemedText } from "@/components/ui/themed-text";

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

  return (
    <View style={[{ gap: 6 }, containerStyle]}>
      {label && (
        <ThemedText variant="label" color={theme.colors.textSecondary} style={inputStyles.label}>
          {label}
        </ThemedText>
      )}
      <View
        style={[
          inputStyles.wrapper,
          hasError ? inputStyles.errorBorder : inputStyles.defaultBorder,
          style,
        ]}
      >
        {icon && <View style={inputStyles.iconWrapper}>{icon}</View>}
        <TextInput
          style={[inputStyles.input, icon ? inputStyles.inputWithIcon : undefined]}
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
  defaultBorder: {
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  errorBorder: {
    borderWidth: 1,
    borderColor: "#EF4444",
    backgroundColor: "#FEF2F2",
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  input: {
    flex: 1,
    color: "#0F172A",
    height: 48,
  },
  inputWithIcon: { paddingLeft: 8 },
  iconWrapper: { marginRight: 8 },
  errorText: { marginTop: 2 },
});
