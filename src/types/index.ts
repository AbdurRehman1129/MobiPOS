/**
 * Core domain types for MobiPOS.
 * All monetary values are stored as integer minor currency units (paise)
 * to avoid floating-point errors.
 */

export type Role = "admin" | "cashier";

export type Currency = "PKR" | "USD" | "EUR" | "GBP";

export interface ShopSettings {
  id: string;
  shopName: string;
  ownerName: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  currency: Currency;
  warrantyPolicy: string;
  receiptFooter: string;
  logoUri: string | null;
  adminPinHash: string | null;
  autoLockMinutes: number;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  username: string;
  role: Role;
  pinHash: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  userId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: string | null; // JSON
  createdAt: string;
}

/** Minor currency units (e.g. paise for PKR). */
export type MinorUnits = number;

/** Convert a decimal amount to minor units (paise). */
export function toMinorUnits(amount: number): MinorUnits {
  return Math.round(amount * 100);
}

/** Convert minor units to a decimal amount. */
export function fromMinorUnits(minor: MinorUnits): number {
  return minor / 100;
}

/** Format minor units as a display string with currency symbol. */
export function formatMoney(minor: MinorUnits, currency: Currency = "PKR"): string {
  const symbol = currency === "PKR" ? "Rs" : currency;
  const abs = Math.abs(minor);
  const whole = Math.floor(abs / 100);
  const frac = abs % 100;
  const sign = minor < 0 ? "-" : "";
  return `${sign}${symbol} ${whole}.${frac.toString().padStart(2, "0")}`;
}
