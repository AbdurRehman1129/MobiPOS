import { Platform, StyleSheet, Text, type TextProps } from "react-native";

import { useTheme } from "@/hooks/use-theme";

export type ThemedTextProps = TextProps & {
  variant?: "title" | "heading" | "body" | "bodySmall" | "label" | "code" | "caption" | "captionSmall";
  color?: string;
  weight?: "regular" | "medium" | "semibold" | "bold";
};

export function ThemedText({ style, variant = "body", color, weight, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return (
    <Text
      style={[
        {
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
  title: { fontSize: 28, lineHeight: 36, fontWeight: "800" },
  heading: { fontSize: 22, lineHeight: 28, fontWeight: "700" },
  body: { fontSize: 16, lineHeight: 22, fontWeight: "500" },
  bodySmall: { fontSize: 14, lineHeight: 20, fontWeight: "500" },
  label: { fontSize: 14, lineHeight: 20, fontWeight: "600" },
  code: {
    fontSize: 12,
    lineHeight: 16,
    fontFamily: Platform.select({ android: "monospace" }) ?? "monospace",
  },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: "500" },
  captionSmall: { fontSize: 11, lineHeight: 14, fontWeight: "500" },
});

const weightStyles = StyleSheet.create({
  regular: { fontWeight: "500" },
  medium: { fontWeight: "600" },
  semibold: { fontWeight: "700" },
  bold: { fontWeight: "800" },
});
