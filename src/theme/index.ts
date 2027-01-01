/**
 * MobiPOS theme — light / dark modes.
 * Built on centralized design tokens in @/theme/tokens.
 */

import { useColorScheme } from "react-native";

import { Colors as TokenColors, BorderRadius, Elevation, Motion, Spacing, Typography } from "@/theme/tokens";

export type ThemeName = "light" | "dark";

export interface Theme {
  name: ThemeName;
  colors: {
    background: string;
    surface: string;
    surfaceElevated: string;
    surfaceHover: string;
    surfaceDisabled: string;
    text: string;
    textSecondary: string;
    textMuted: string;
    border: string;
    borderLight: string;
    brand: string;
    brandDark: string;
    brandSurface: string;
    brandText: string;
    success: string;
    successLight: string;
    warning: string;
    warningLight: string;
    error: string;
    errorLight: string;
    inverse: string;
    inverseSecondary: string;
    overlay: string;
  };
  spacing: typeof Spacing;
  borderRadius: typeof BorderRadius;
  elevation: typeof Elevation;
  typography: typeof Typography;
  motion: typeof Motion;
}

const baseColors = {
  light: {
    background: TokenColors.slate[50],
    surface: TokenColors.neutral.white,
    surfaceElevated: TokenColors.slate[100],
    surfaceHover: TokenColors.slate[200],
    surfaceDisabled: TokenColors.slate[50],
    text: TokenColors.slate[900],
    textSecondary: TokenColors.slate[600],
    textMuted: "#56677E",
    border: "#D6E0E9",
    borderLight: TokenColors.slate[100],
    brand: TokenColors.brand.teal,
    brandDark: TokenColors.brand.tealDark,
    brandSurface: TokenColors.brand.tealLight,
    brandText: TokenColors.brand.tealDark,
    success: "#047857",
    successLight: TokenColors.semantic.successLight,
    warning: "#92400E",
    warningLight: TokenColors.semantic.warningLight,
    error: "#BE123C",
    errorLight: TokenColors.semantic.errorLight,
    inverse: TokenColors.neutral.white,
    inverseSecondary: TokenColors.slate[400],
    overlay: "rgba(0,0,0,0.45)",
  },
  dark: {
    background: TokenColors.slate[950],
    surface: TokenColors.slate[900],
    surfaceElevated: TokenColors.slate[800],
    surfaceHover: TokenColors.slate[700],
    surfaceDisabled: TokenColors.slate[800],
    text: TokenColors.slate[50],
    textSecondary: TokenColors.slate[300],
    textMuted: TokenColors.slate[400],
    border: TokenColors.slate[800],
    borderLight: TokenColors.slate[900],
    brand: TokenColors.brand.emerald,
    brandDark: TokenColors.brand.emeraldDark,
    brandSurface: "#103D38",
    brandText: "#80E8CA",
    success: "#6EE7B7",
    successLight: "#073B32",
    warning: "#FBBF24",
    warningLight: "#412D12",
    error: "#FDA4AF",
    errorLight: "#481826",
    inverse: TokenColors.neutral.white,
    inverseSecondary: TokenColors.slate[500],
    overlay: "rgba(0,0,0,0.6)",
  },
} as const;

export function useTheme(): Theme {
  const scheme = useColorScheme();
  const name: ThemeName = scheme === "dark" ? "dark" : "light";
  return {
    name,
    colors: baseColors[name],
    spacing: Spacing,
    borderRadius: BorderRadius,
    elevation: Elevation,
    typography: Typography,
    motion: Motion,
  };
}
