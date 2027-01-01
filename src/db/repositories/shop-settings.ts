/**
 * Repository for shop_settings — the single shop configuration row.
 */

import { getDatabase } from "@/db/connection";
import { ShopSettings } from "@/types";
import type { SQLiteBindValue } from "expo-sqlite";

export function mapShopSettingsRow(row: Record<string, unknown>): ShopSettings {
  return {
    id: row.id as string,
    shopName: row.shop_name as string,
    ownerName: row.owner_name as string,
    address: row.address as string,
    phone: row.phone as string,
    whatsappNumber: row.whatsapp_number as string,
    currency: row.currency as ShopSettings["currency"],
    warrantyPolicy: row.warranty_policy as string,
    receiptFooter: row.receipt_footer as string,
    logoUri: (row.logo_uri as string) ?? null,
    adminPinHash: (row.admin_pin_hash as string) ?? null,
    autoLockMinutes: (row.auto_lock_minutes as number) ?? 5,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** Get the single shop settings row. */
export async function getShopSettings(): Promise<ShopSettings | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM shop_settings WHERE id = 'single'`
  );
  return row ? mapShopSettingsRow(row) : null;
}

/** Upsert shop settings. Only the single 'single' row may exist. */
export async function upsertShopSettings(settings: Partial<ShopSettings>): Promise<void> {
  const db = await getDatabase();

  const existing = await getShopSettings();

  const values: Record<string, unknown> = {
    ...(settings.shopName !== undefined && { shop_name: settings.shopName }),
    ...(settings.ownerName !== undefined && { owner_name: settings.ownerName }),
    ...(settings.address !== undefined && { address: settings.address }),
    ...(settings.phone !== undefined && { phone: settings.phone }),
    ...(settings.whatsappNumber !== undefined && { whatsapp_number: settings.whatsappNumber }),
    ...(settings.currency !== undefined && { currency: settings.currency }),
    ...(settings.warrantyPolicy !== undefined && { warranty_policy: settings.warrantyPolicy }),
    ...(settings.receiptFooter !== undefined && { receipt_footer: settings.receiptFooter }),
    ...(settings.logoUri !== undefined && { logo_uri: settings.logoUri }),
    ...(settings.adminPinHash !== undefined && { admin_pin_hash: settings.adminPinHash }),
    ...(settings.autoLockMinutes !== undefined && { auto_lock_minutes: settings.autoLockMinutes }),
    updated_at: new Date().toISOString(),
  };

  const keys = Object.keys(values) as (keyof typeof values)[];
  const bindValues = keys.map((key) => values[key]);

  if (existing) {
    const setClause = keys.map((key) => `${key} = ?`).join(", ");
    await db.runAsync(
      `UPDATE shop_settings SET ${setClause} WHERE id = 'single'`,
      ...(bindValues as SQLiteBindValue[])
    );
  } else {
    const columns = keys.join(", ");
    const placeholders = keys.map(() => "?").join(", ");
    await db.runAsync(
      `INSERT INTO shop_settings (id, ${columns}) VALUES ('single', ${placeholders})`,
      ...(bindValues as SQLiteBindValue[])
    );
  }
}

/** Update only the logo URI. */
export async function updateLogoUri(uri: string | null): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE shop_settings SET logo_uri = ?, updated_at = ? WHERE id = 'single'`,
    uri,
    new Date().toISOString()
  );
}

/** Update the admin PIN hash. */
export async function updateAdminPinHash(pinHash: string | null): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE shop_settings SET admin_pin_hash = ?, updated_at = ? WHERE id = 'single'`,
    pinHash,
    new Date().toISOString()
  );
}
