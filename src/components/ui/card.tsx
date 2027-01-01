import { StyleSheet, View, type ViewProps } from "react-native";

export type CardProps = ViewProps & {
  elevated?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
};

export function Card({ elevated = false, padding = "md", style, children, ...otherProps }: CardProps) {
  return (
    <View
      style={[
        cardStyles.container,
        elevated ? cardStyles.elevated : cardStyles.default,
        cardStyles.padding[padding],
        style,
      ]}
      {...otherProps}
    >
      {children}
    </View>
  );
}

const paddings = {
  none: { padding: 0 },
  sm: { padding: 12 },
  md: { padding: 16 },
  lg: { padding: 24 },
} as const;

const cardStyles = StyleSheet.create({
  container: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
  default: {
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
  elevated: {
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  padding: paddings as any,
});
