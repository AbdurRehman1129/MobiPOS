/**
 * Icon — professional monochrome text symbols.
 *
 * No native SVG dependency (react-native-svg crashes on the current dev APK).
 * Symbols render as text and inherit color/fontWeight from style. Use with a
 * visible text label for actions that lack a clean text symbol (search, user,
 * lock, etc.) rather than a standalone pictographic emoji.
 */

import { StyleSheet, Text, type TextProps } from "react-native";

import { useTheme } from "@/hooks/use-theme";
import { Icons, IconName } from "@/theme/tokens";

export type IconProps = TextProps & {
  name: IconName;
  size?: number;
  color?: string;
  weight?: "regular" | "medium" | "semibold" | "bold";
};

export function Icon({ name, size, color, weight, ...rest }: IconProps) {
  const theme = useTheme();

  return (
    <Text
      style={[
        iconStyles.base,
        { fontSize: size, color: color ?? theme.colors.textSecondary },
        weight && { fontWeight: weight },
        rest.style,
      ]}
      {...rest}
    >
      {Icons[name]}
    </Text>
  );
}

const iconStyles = StyleSheet.create({
  base: {
    textAlign: "center",
    includeFontPadding: false,
  },
});
