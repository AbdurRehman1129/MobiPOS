/**
 * ThemedText — the single type scale for MobiPOS.
 *
 * Every variant maps to a token in src/theme/tokens.ts. Screens must not
 * hardcode fontSize; combine a variant with a weight override when a step
 * needs to be heavier or lighter.
 */

import { Platform, StyleSheet, Text, type TextProps } from "react-native";

import { useTheme } from "@/hooks/use-theme";
import { Typography } from "@/theme/tokens";

export type ThemedTextProps = TextProps & {
  variant?:
    "title" | "heading" | "h2" | "h3" | "body" | "bodySmall" | "label" | "code" | "caption" | "captionSmall";
  color?: string;
  weight?: "regular" | "medium" | "semibold" | "bold";
};

export function ThemedText({ style, variant = "body", color, weight, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return (
    <Text
      style={[
        {
          flexShrink: 1,
          color: color ? (theme.colors[color as keyof typeof theme.colors] ?? color) : theme.colors.text,
        },
        textStyles[variant],
        weight && weightStyles[weight],
        style,
      ]}
      {...rest}
    />
  );
}

const textStyles = StyleSheet.create({
  title: Typography.display,
  heading: Typography.h1,
  h2: Typography.h2,
  h3: Typography.h3,
  body: Typography.body,
  bodySmall: Typography.bodySmall,
  label: Typography.label,
  code: {
    ...Typography.captionSmall,
    fontFamily: Platform.select({ android: "monospace" }) ?? "monospace",
  },
  caption: Typography.caption,
  captionSmall: Typography.captionSmall,
});

const weightStyles = StyleSheet.create({
  regular: { fontWeight: "400" },
  medium: { fontWeight: "500" },
  semibold: { fontWeight: "600" },
  bold: { fontWeight: "700" },
});
