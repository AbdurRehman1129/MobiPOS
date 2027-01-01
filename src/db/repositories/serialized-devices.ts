/**
 * Repository for serialized devices (mobile phones tracked by IMEI/serial).
 */

import * as SQLite from "expo-sqlite";
import { randomUUID } from "expo-crypto";

import { getDatabase } from "@/db/connection";
import type { ProductCondition, SerializedDevice, StockStatus } from "@/types/product";

export function mapSerializedDeviceRow(row: Record<string, unknown>): SerializedDevice {
  return {
    id: row.id as string,
    productId: row.product_id as string,
    imei1: (row.imei_1 as string) ?? null,
    imei2: (row.imei_2 as string) ?? null,
    serialNumber: (row.serial_number as string) ?? null,
    ram: (row.ram as string) ?? null,
    storage: (row.storage as string) ?? null,
    color: (row.color as string) ?? null,
    condition: (row.condition as ProductCondition) ?? null,
    ptaApproved: (row.pta_approved as number) === 1,
    stockStatus: (row.stock_status as StockStatus) ?? "in_stock",
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** Create a serialized device record for a phone product. */
export async function createSerializedDevice(params: {
  productId: string;
  imei1?: string | null;
  imei2?: string | null;
  serialNumber?: string | null;
  ram?: string | null;
  storage?: string | null;
  color?: string | null;
  condition?: ProductCondition | null;
  ptaApproved?: boolean | null;
  stockStatus?: StockStatus;
}): Promise<SerializedDevice> {
  const db = await getDatabase();
  const id = randomUUID();
  await db.runAsync(
    `INSERT INTO serialized_devices (
      id, product_id, imei_1, imei_2, serial_number, ram, storage, color,
      condition, pta_approved, stock_status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    params.productId,
    params.imei1 ?? null,
    params.imei2 ?? null,
    params.serialNumber ?? null,
    params.ram ?? null,
    params.storage ?? null,
    params.color ?? null,
    params.condition ?? null,
    params.ptaApproved ? 1 : 0,
    params.stockStatus ?? "in_stock"
  );
  const device = await getSerializedDeviceById(id);
  if (!device) throw new Error("Failed to create serialized device");
  return device;
}

/** Get a serialized device by ID. */
export async function getSerializedDeviceById(id: string): Promise<SerializedDevice | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM serialized_devices WHERE id = ?`,
    id
  );
  return row ? mapSerializedDeviceRow(row) : null;
}

/** List serialized devices for a product. */
export async function listSerializedDevicesForProduct(
  productId: string
): Promise<SerializedDevice[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM serialized_devices
     WHERE product_id = ?
     ORDER BY created_at DESC`,
    productId
  );
  return rows.map(mapSerializedDeviceRow);
}

/** Find a serialized device by IMEI. */
export async function findSerializedDeviceByImei(imei: string): Promise<SerializedDevice | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM serialized_devices WHERE imei_1 = ? OR imei_2 = ?`,
    imei,
    imei
  );
  return row ? mapSerializedDeviceRow(row) : null;
}

/** Update a serialized device. */
export async function updateSerializedDevice(
  id: string,
  updates: Partial<{
    imei1: string | null;
    imei2: string | null;
    serialNumber: string | null;
    ram: string | null;
    storage: string | null;
    color: string | null;
    condition: ProductCondition | null;
    ptaApproved: boolean | null;
    stockStatus: StockStatus;
  }>
): Promise<void> {
  const db = await getDatabase();
  const fields: string[] = [];
  const values: (string | number | boolean | null)[] = [];

  const setField = (
    value: string | number | boolean | null | undefined,
    dbKey: string
  ) => {
    if (value !== undefined) {
      fields.push(`${dbKey} = ?`);
      values.push(value);
    }
  };

  setField(updates.imei1, "imei_1");
  setField(updates.imei2, "imei_2");
  setField(updates.serialNumber, "serial_number");
  setField(updates.ram, "ram");
  setField(updates.storage, "storage");
  setField(updates.color, "color");
  setField(updates.condition, "condition");
  setField(updates.ptaApproved ? 1 : 0, "pta_approved");
  setField(updates.stockStatus, "stock_status");

  if (fields.length === 0) return;

  fields.push("updated_at = ?");
  values.push(new Date().toISOString());
  values.push(id);

  await db.runAsync(
    `UPDATE serialized_devices SET ${fields.join(", ")} WHERE id = ?`,
    ...values
  );
}

/** Delete a serialized device. */
export async function deleteSerializedDevice(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(`DELETE FROM serialized_devices WHERE id = ?`, id);
}
