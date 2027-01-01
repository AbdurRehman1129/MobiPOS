import { View, type ViewProps } from "react-native";

import { useTheme } from "@/hooks/use-theme";

export type ThemedViewProps = ViewProps & {
  bg?: keyof NonNullable<ReturnType<typeof useTheme>["colors"]>;
  /** Optional spacing/layout shorthands so screens stay concise. */
  px?: number;
  py?: number;
  pt?: number;
  pb?: number;
  mx?: number;
  my?: number;
  mt?: number;
  mb?: number;
  ml?: number;
  mr?: number;
  pl?: number;
  pr?: number;
  flex?: number;
};

export function ThemedView({
  style,
  bg,
  px,
  py,
  pt,
  pb,
  mx,
  my,
  mt,
  mb,
  ml,
  mr,
  pl,
  pr,
  flex,
  ...otherProps
}: ThemedViewProps) {
  const theme = useTheme();
  const backgroundColor = bg ? theme.colors[bg] : theme.colors.background;

  const spacing = {
    ...(px != null ? { paddingHorizontal: px } : {}),
    ...(py != null ? { paddingVertical: py } : {}),
    ...(mx != null ? { marginHorizontal: mx } : {}),
    ...(my != null ? { marginVertical: my } : {}),
    ...(mt != null ? { marginTop: mt } : {}),
    ...(mb != null ? { marginBottom: mb } : {}),
    ...(ml != null ? { marginLeft: ml } : {}),
    ...(mr != null ? { marginRight: mr } : {}),
    ...(pt != null ? { paddingTop: pt } : {}),
    ...(pb != null ? { paddingBottom: pb } : {}),
    ...(pl != null ? { paddingLeft: pl } : {}),
    ...(pr != null ? { paddingRight: pr } : {}),
    ...(flex != null ? { flex } : {}),
  } as ViewProps["style"];

  return (
    <View style={[bg ? {} : { backgroundColor }, spacing, style]} {...otherProps} />
  );
}
