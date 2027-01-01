/**
 * Icon — professional monochrome text symbols.
 *
 * No native SVG dependency (react-native-svg crashes on the current dev APK).
 * Symbols render as text and inherit color/fontWeight from style. Use with a
 * visible text label for actions that lack a clean text symbol (search, user,
 * lock, etc.) rather than a standalone pictographic emoji.
 */

import { Image, StyleSheet, Text, type TextProps } from "react-native";

import { useTheme } from "@/hooks/use-theme";
import { Icons, IconName } from "@/theme/tokens";

export type IconProps = TextProps & {
  name: IconName;
  size?: number;
  color?: string;
  weight?: "regular" | "medium" | "semibold" | "bold";
};

export function Icon({ name, size, color, weight, style, ...rest }: IconProps) {
  const theme = useTheme();

  const tintColor = theme.colors[color as keyof typeof theme.colors] ?? color ?? theme.colors.textSecondary;
  if (name === "eye" || name === "eyeOff") {
    return (
      <Image
        accessible={false}
        source={
          name === "eye"
            ? require("../../../assets/controls/eye.png")
            : require("../../../assets/controls/eyeOff.png")
        }
        style={{ width: size ?? 22, height: size ?? 22, tintColor }}
      />
    );
  }

  return (
    <Text
      style={[iconStyles.base, { fontSize: size, color: tintColor }, weight && { fontWeight: weight }, style]}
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
