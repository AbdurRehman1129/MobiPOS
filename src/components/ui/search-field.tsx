/**
 * SearchField — animated search input with clear button and optional icon.
 */

import { Pressable, StyleSheet, Text, View, type TextInputProps, type ViewProps } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { Input } from "@/components/ui/input";
import { useTheme } from "@/hooks/use-theme";
import { BorderRadius, Motion } from "@/theme/tokens";

export interface SearchFieldProps extends TextInputProps {
  label?: string;
  placeholder?: string;
  icon?: React.ReactNode;
  onClear?: () => void;
  containerStyle?: ViewProps["style"];
}

export function SearchField({
  label,
  placeholder,
  icon,
  onClear,
  value,
  onChangeText,
  containerStyle,
  style,
  ...props
}: SearchFieldProps) {
  const theme = useTheme();

  const focused = useSharedValue(0);

  const animatedContainer = useAnimatedStyle(() => ({
    borderColor: focused.value === 1 ? theme.colors.brand : theme.colors.border,
    borderWidth: focused.value === 1 ? 1.5 : 1,
  }));

  const handleFocus = () => {
    focused.value = withSpring(1, Motion.springQuick);
  };

  const handleBlur = () => {
    focused.value = withSpring(0, Motion.springQuick);
  };

  const hasValue = value != null && value.length > 0;

  return (
    <View style={[searchStyles.container, containerStyle]}>
      {label ? (
        <Animated.View style={[searchStyles.labelWrapper, animatedContainer]}>
          <Input
            label={label}
            placeholder={placeholder}
            value={value}
            onChangeText={onChangeText}
            onFocus={handleFocus}
            onBlur={handleBlur}
            icon={icon}
            style={style}
            containerStyle={searchStyles.inputContainer}
            {...(props as TextInputProps)}
          />
          {hasValue && onClear && (
            <Pressable
              onPress={onClear}
              style={[searchStyles.clearButton, { backgroundColor: theme.colors.surfaceElevated }]}
            >
              <Text style={[searchStyles.clearText, { color: theme.colors.textSecondary }]}>✕</Text>
            </Pressable>
          )}
        </Animated.View>
      ) : (
        <Animated.View style={[searchStyles.wrapper, animatedContainer]}>
          <Input
            placeholder={placeholder}
            value={value}
            onChangeText={onChangeText}
            onFocus={handleFocus}
            onBlur={handleBlur}
            icon={icon}
            style={style}
            containerStyle={searchStyles.inputContainer}
            {...(props as TextInputProps)}
          />
          {hasValue && onClear && (
            <Pressable
              onPress={onClear}
              style={[searchStyles.clearButton, { backgroundColor: theme.colors.surfaceElevated }]}
            >
              <Text style={[searchStyles.clearText, { color: theme.colors.textSecondary }]}>✕</Text>
            </Pressable>
          )}
        </Animated.View>
      )}
    </View>
  );
}

const searchStyles = StyleSheet.create({
  container: {},
  labelWrapper: {},
  wrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    overflow: "hidden",
  },
  inputContainer: { flex: 1 },
  clearButton: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  clearText: { fontSize: 14, fontWeight: "700" },
});
