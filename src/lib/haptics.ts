/**
 * Haptic feedback helper using expo-haptics (already installed).
 * Light, meaningful tactile feedback for key interactions.
 * Safe to call — errors are swallowed so haptics never block UI.
 */

import * as Haptics from "expo-haptics";

let impactLight: (() => void) | null = null;
let impactMedium: (() => void) | null = null;
let impactHeavy: (() => void) | null = null;
let selection: (() => void) | null = null;
let notificationSuccess: (() => void) | null = null;
let notificationWarning: (() => void) | null = null;
let notificationError: (() => void) | null = null;

try {
  impactLight = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  impactMedium = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  impactHeavy = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
  selection = () => Haptics.selectionAsync();
  notificationSuccess = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  notificationWarning = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  notificationError = () => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
} catch {
  // expo-haptics may not be available on all platforms; silent no-op.
}

/** Light tap — button press, toggle, small interaction. */
export function hapticsLight() {
  impactLight?.();
}

/** Medium press — add to cart, confirm action. */
export function hapticsMedium() {
  impactMedium?.();
}

/** Heavy impact — delete, error, major action. */
export function hapticsHeavy() {
  impactHeavy?.();
}

/** Selection change — picker, tab switch. */
export function hapticsSelection() {
  selection?.();
}

/** Success — completed sale, saved record. */
export function hapticsSuccess() {
  notificationSuccess?.();
}

/** Warning — validation issue, low stock. */
export function hapticsWarning() {
  notificationWarning?.();
}

/** Error — failed operation, duplicate, insufficient stock. */
export function hapticsError() {
  notificationError?.();
}
