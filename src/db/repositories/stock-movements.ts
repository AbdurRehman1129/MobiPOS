/**
 * Repository for stock movements — the audit trail for every stock change.
 * All stock mutations (purchases, sales, returns, damage, adjustments) are
 * recorded here so inventory can always be reconstructed.
 */

import * as SQLite from "expo-sqlite";
import { randomUUID } from "expo-crypto";

import { getDatabase } from "@/db/connection";
import { StockMovement } from "@/types/product";

export function mapStockMovementRow(row: Record<string, unknown>): StockMovement {
  return {
    id: row.id as string,
    productId: row.product_id as string,
    serializedDeviceId: (row.serialized_device_id as string) ?? null,
    type: row.type as StockMovement["type"],
    quantity: row.quantity as number,
    previousStock: row.previous_stock as number,
    newStock: row.new_stock as number,
    unitCost: (row.unit_cost as number) ?? null,
    referenceType: (row.reference_type as string) ?? null,
    referenceId: (row.reference_id as string) ?? null,
    notes: (row.notes as string) ?? null,
    createdAt: row.created_at as string,
  };
}

export type StockMovementWithProduct = StockMovement & {
  productName: string | null;
  productSku: string | null;
};

/** Record a stock movement inside an existing transaction (txn or db). */
export async function createStockMovement(params: {
  productId: string;
  serializedDeviceId?: string | null;
  type: StockMovement["type"];
  quantity: number;
  previousStock: number;
  newStock: number;
  unitCost?: number | null;
  referenceType?: string | null;
  referenceId?: string | null;
  notes?: string | null;
  txn?: SQLite.SQLiteDatabase; // optional: run within an existing transaction
}): Promise<void> {
  const db = params.txn ?? (await getDatabase());
  await db.runAsync(
    `INSERT INTO stock_movements (
      id, product_id, serialized_device_id, type, quantity,
      previous_stock, new_stock, unit_cost, reference_type, reference_id, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    randomUUID(),
    params.productId,
    params.serializedDeviceId ?? null,
    params.type,
    params.quantity,
    params.previousStock,
    params.newStock,
    params.unitCost ?? null,
    params.referenceType ?? null,
    params.referenceId ?? null,
    params.notes ?? null
  );
}

/** List stock movements for a product, newest first. */
export async function listStockMovementsForProduct(
  productId: string,
  limit = 50
): Promise<StockMovement[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM stock_movements
     WHERE product_id = ?
     ORDER BY created_at DESC
     LIMIT ?`,
    productId,
    limit
  );
  return rows.map(mapStockMovementRow);
}

/** List recent stock movements across all products. */
export async function listRecentStockMovements(limit = 100): Promise<StockMovementWithProduct[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT sm.*, p.name AS product_name, p.sku AS product_sku
     FROM stock_movements sm
     LEFT JOIN products p ON sm.product_id = p.id
     ORDER BY sm.created_at DESC
     LIMIT ?`,
    limit
  );
  return rows.map((row) => ({
    ...mapStockMovementRow(row),
    productName: (row.product_name as string) ?? null,
    productSku: (row.product_sku as string) ?? null,
  }));
}
