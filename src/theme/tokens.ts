/**
 * MobiPOS design tokens — centralized premium design system.
 *
 * Palette: deep teal (#0F766E), emerald (#10B981), dark slate (#0F172A), off-white (#F8FAFC).
 * All spacing, radius, elevation, typography, and animation values live here so every
 * screen stays consistent. Prefer these tokens over hardcoded values.
 */

export const Colors = {
  brand: {
    teal: "#0F766E",
    tealDark: "#0B5F56",
    tealLight: "#E0F2F1",
    emerald: "#10B981",
    emeraldDark: "#059669",
    emeraldLight: "#D1FAE5",
  },
  slate: {
    50: "#F8FAFC",
    100: "#F1F5F9",
    200: "#E2E8F0",
    300: "#CBD5E1",
    400: "#94A3B8",
    500: "#64748B",
    600: "#475569",
    700: "#334155",
    800: "#1E293B",
    900: "#0F172A",
    950: "#020617",
  },
  neutral: {
    white: "#FFFFFF",
    black: "#000000",
  },
  semantic: {
    success: "#10B981",
    successLight: "#ECFDF5",
    warning: "#F59E0B",
    warningLight: "#FFFBEB",
    error: "#EF4444",
    errorLight: "#FEF2F2",
    info: "#0F766E",
    infoLight: "#E0F2F1",
    surface: "#FFFFFF",
    surfaceElevated: "#F1F5F9",
    surfaceHover: "#E2E8F0",
    surfaceDisabled: "#F1F5F9",
  },
} as const;

export type ColorName = keyof typeof Colors.brand | keyof typeof Colors.slate;

/**
 * Typography scale — modular, distinguishable steps.
 * Screen title (h1) > section title (h2) > subsection (h3) > body > caption.
 * Money uses tabular numerals so columns align.
 */
export const Typography = {
  display: { fontSize: 30, lineHeight: 36, fontWeight: "800" as const, letterSpacing: -0.5 },
  h1: { fontSize: 22, lineHeight: 28, fontWeight: "700" as const, letterSpacing: -0.2 },
  h2: { fontSize: 18, lineHeight: 24, fontWeight: "600" as const },
  h3: { fontSize: 15, lineHeight: 20, fontWeight: "600" as const },
  body: { fontSize: 15, lineHeight: 22, fontWeight: "500" as const },
  bodySmall: { fontSize: 14, lineHeight: 20, fontWeight: "500" as const },
  label: { fontSize: 12, lineHeight: 16, fontWeight: "600" as const, textTransform: "uppercase" as const, letterSpacing: 0.5 },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: "500" as const },
  captionSmall: { fontSize: 11, lineHeight: 14, fontWeight: "500" as const },
  money: { fontSize: 20, lineHeight: 24, fontWeight: "800" as const, letterSpacing: -0.5 },
  moneySmall: { fontSize: 16, lineHeight: 20, fontWeight: "700" as const },
} as const;

/**
 * Spacing scale (8px base).
 */
export const Spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  massive: 40,
} as const;

/**
 * Border radius scale — modest, never pill-everything.
 */
export const BorderRadius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  xxl: 24,
  full: 9999,
} as const;

/**
 * Elevation presets (iOS shadow + Android elevation). Subtle, never heavy.
 */
export const Elevation = {
  none: {},
  sm: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 3,
  },
  lg: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 6,
  },
  xl: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 10,
  },
} as const;

/**
 * Animation timings and spring configs for Reanimated.
 */
export const Motion = {
  durationInstant: 0,
  durationFast: 150,
  durationNormal: 250,
  durationSlow: 400,
  springGentle: { damping: 22, stiffness: 180, mass: 1 },
  springQuick: { damping: 18, stiffness: 220, mass: 1 },
  springBouncy: { damping: 14, stiffness: 260, mass: 1 },
  easeOut: [0.25, 0.8, 0.25, 1],
  easeInOut: [0.4, 0, 0.2, 1],
} as const;

/**
 * Z-index layers.
 */
export const ZIndex = {
  content: 1,
  dropdown: 100,
  modal: 1000,
  overlay: 1100,
  toast: 1200,
} as const;

/**
 * Professional monochrome icon symbols (Unicode text — no native SVG dependency).
 * Used by the Icon component. These are text symbols, not pictographic emoji.
 * For actions without a clean text symbol (search, user, lock, etc.), pair the
 * symbol with a visible text label rather than using a standalone emoji icon.
 */
export const Icons = {
  check: "✓",
  cross: "✕",
  chevronRight: "›",
  chevronDown: "˅",
  chevronUp: "˄",
  arrowRight: "→",
  arrowLeft: "←",
  arrowUp: "↑",
  arrowDown: "↓",
  plus: "+",
  minus: "−",
  menu: "≡",
  close: "✕",
  rupee: "₨",
  warning: "⚠",
  info: "ℹ",
  phone: "☎",
  percent: "%",
  refresh: "↻",
  share: "↗",
  star: "★",
  dot: "•",
  separator: "|",
  barcode: "║",
  cash: "₨",
  mobile: "▭",
  edit: "✎",
  trash: "✕",
  eye: "◉",
  eyeOff: "⊗",
} as const;

export type IconName = keyof typeof Icons;
