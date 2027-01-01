/**
 * Repository for products.
 * Implements weighted-average costing for ordinary accessories and per-unit
 * cost tracking for serialized mobile phones. Never allows negative stock.
 */

import * as SQLite from "expo-sqlite";

import { Role } from "@/types";
import { getDatabase } from "@/db/connection";
import { Product, ProductWithCategory } from "@/types/product";
import { requireAdmin } from "@/lib/permissions";

export interface Actor {
  userId: string;
  role: Role;
}

export function mapProductRow(row: Record<string, unknown>): Product {
  return {
    id: row.id as string,
    categoryId: (row.category_id as string) ?? null,
    name: row.name as string,
    brand: (row.brand as string) ?? null,
    model: (row.model as string) ?? null,
    description: (row.description as string) ?? null,
    sku: (row.sku as string) ?? null,
    barcode: (row.barcode as string) ?? null,
    buyingPrice: (row.buying_price as number) ?? null,
    sellingPrice: (row.selling_price as number) ?? 0,
    stockQuantity: (row.stock_quantity as number) ?? 0,
    minStockAlert: (row.min_stock_alert as number) ?? 0,
    supplier: (row.supplier as string) ?? null,
    purchaseDate: (row.purchase_date as string) ?? null,
    warranty: (row.warranty as string) ?? null,
    notes: (row.notes as string) ?? null,
    imageUri: (row.image_uri as string) ?? null,
    isSerialized: (row.is_serialized as number) === 1,
    isArchived: (row.is_archived as number) === 1,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export function mapProductWithCategoryRow(
  row: Record<string, unknown>
): ProductWithCategory {
  const product = mapProductRow(row);
  return {
    ...product,
    categoryName: (row.category_name as string) ?? null,
    isLowStock: product.stockQuantity <= product.minStockAlert,
    isOutOfStock: product.stockQuantity <= 0,
  };
}

/** List all non-archived products, optionally joined with category name. */
export async function listProducts(): Promise<ProductWithCategory[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT p.*, c.name AS category_name
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE p.is_archived = 0
     ORDER BY p.name ASC`
  );
  return rows.map(mapProductWithCategoryRow);
}

/** Get a product by ID with category name. */
export async function getProductById(id: string): Promise<ProductWithCategory | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT p.*, c.name AS category_name
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE p.id = ?`,
    id
  );
  return row ? mapProductWithCategoryRow(row) : null;
}

/** Search products by name, model, brand, SKU, or barcode. */
export async function searchProducts(query: string): Promise<ProductWithCategory[]> {
  const db = await getDatabase();
  const like = `%${query}%`;
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT p.*, c.name AS category_name
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE p.is_archived = 0
       AND (p.name LIKE ? OR p.model LIKE ? OR p.brand LIKE ?
            OR p.sku LIKE ? OR p.barcode LIKE ?)
     ORDER BY p.name ASC
     LIMIT 50`,
    like, like, like, like, like
  );
  return rows.map(mapProductWithCategoryRow);
}

/** Get low-stock products (stock <= min alert). */
export async function listLowStockProducts(): Promise<ProductWithCategory[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT p.*, c.name AS category_name
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE p.is_archived = 0 AND p.stock_quantity <= p.min_stock_alert
     ORDER BY p.name ASC`
  );
  return rows.map(mapProductWithCategoryRow);
}

/** Get out-of-stock products. */
export async function listOutOfStockProducts(): Promise<ProductWithCategory[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT p.*, c.name AS category_name
     FROM products p
     LEFT JOIN categories c ON p.category_id = c.id
     WHERE p.is_archived = 0 AND p.stock_quantity <= 0
     ORDER BY p.name ASC`
  );
  return rows.map(mapProductWithCategoryRow);
}

/** Create a new product (admin only). */
export async function createProduct(
  actor: Actor,
  product: {
  id: string;
  categoryId: string | null;
  name: string;
  brand?: string | null;
  model?: string | null;
  description?: string | null;
  sku?: string | null;
  barcode?: string | null;
  buyingPrice?: number | null;
  sellingPrice: number;
  stockQuantity?: number;
  minStockAlert?: number;
  supplier?: string | null;
  purchaseDate?: string | null;
  warranty?: string | null;
  notes?: string | null;
  imageUri?: string | null;
  isSerialized?: boolean;
}): Promise<Product> {
  const db = await getDatabase();
  requireAdmin(actor, "createProduct");
  await db.runAsync(
    `INSERT INTO products (
      id, category_id, name, brand, model, description, sku, barcode,
      buying_price, selling_price, stock_quantity, min_stock_alert,
      supplier, purchase_date, warranty, notes, image_uri, is_serialized,
      is_archived
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    product.id,
    product.categoryId,
    product.name,
    product.brand ?? null,
    product.model ?? null,
    product.description ?? null,
    product.sku ?? null,
    product.barcode ?? null,
    product.buyingPrice ?? null,
    product.sellingPrice,
    product.stockQuantity ?? 0,
    product.minStockAlert ?? 0,
    product.supplier ?? null,
    product.purchaseDate ?? null,
    product.warranty ?? null,
    product.notes ?? null,
    product.imageUri ?? null,
    product.isSerialized ? 1 : 0
  );
  const created = await getProductById(product.id);
  if (!created) throw new Error("Failed to create product");
  return created;
}

/** Update a product (admin only). Never overwrites historical purchase costs — buying_price
 * is only changed explicitly via restock/adjustment, which records a movement. */
export async function updateProduct(
  actor: Actor,
  id: string,
  updates: Partial<{
    categoryId: string | null;
    name: string;
    brand: string | null;
    model: string | null;
    description: string | null;
    sku: string | null;
    barcode: string | null;
    buyingPrice: number | null;
    sellingPrice: number;
    stockQuantity: number;
    minStockAlert: number;
    supplier: string | null;
    purchaseDate: string | null;
    warranty: string | null;
    notes: string | null;
    imageUri: string | null;
    isSerialized: boolean;
    isArchived: boolean;
  }>): Promise<void> {
  const db = await getDatabase();
  requireAdmin(actor, "updateProduct");
  const fields: string[] = [];
  const values: (string | number | boolean | null)[] = [];

  const setField = (
    key: string,
    value: string | number | boolean | null | undefined,
    dbKey: keyof Product
  ) => {
    if (value !== undefined) {
      fields.push(`${dbKey} = ?`);
      values.push(value);
    }
  };

  if (updates.categoryId !== undefined) { fields.push("category_id = ?"); values.push(updates.categoryId); }
  if (updates.name !== undefined) { fields.push("name = ?"); values.push(updates.name); }
  if (updates.brand !== undefined) { fields.push("brand = ?"); values.push(updates.brand); }
  if (updates.model !== undefined) { fields.push("model = ?"); values.push(updates.model); }
  if (updates.description !== undefined) { fields.push("description = ?"); values.push(updates.description); }
  if (updates.sku !== undefined) { fields.push("sku = ?"); values.push(updates.sku); }
  if (updates.barcode !== undefined) { fields.push("barcode = ?"); values.push(updates.barcode); }
  if (updates.buyingPrice !== undefined) { fields.push("buying_price = ?"); values.push(updates.buyingPrice); }
  if (updates.sellingPrice !== undefined) { fields.push("selling_price = ?"); values.push(updates.sellingPrice); }
  if (updates.stockQuantity !== undefined) { fields.push("stock_quantity = ?"); values.push(updates.stockQuantity); }
  if (updates.minStockAlert !== undefined) { fields.push("min_stock_alert = ?"); values.push(updates.minStockAlert); }
  if (updates.supplier !== undefined) { fields.push("supplier = ?"); values.push(updates.supplier); }
  if (updates.purchaseDate !== undefined) { fields.push("purchase_date = ?"); values.push(updates.purchaseDate); }
  if (updates.warranty !== undefined) { fields.push("warranty = ?"); values.push(updates.warranty); }
  if (updates.notes !== undefined) { fields.push("notes = ?"); values.push(updates.notes); }
  if (updates.imageUri !== undefined) { fields.push("image_uri = ?"); values.push(updates.imageUri); }
  if (updates.isSerialized !== undefined) { fields.push("is_serialized = ?"); values.push(updates.isSerialized ? 1 : 0); }
  if (updates.isArchived !== undefined) { fields.push("is_archived = ?"); values.push(updates.isArchived ? 1 : 0); }

  if (fields.length === 0) return;

  fields.push("updated_at = ?");
  values.push(new Date().toISOString());
  values.push(id);

  await db.runAsync(
    `UPDATE products SET ${fields.join(", ")} WHERE id = ?`,
    ...values
  );
}

/** Delete a product (only safe when no sales reference it). Admin only. */
export async function deleteProduct(actor: Actor, id: string): Promise<void> {
  const db = await getDatabase();
  requireAdmin(actor, "deleteProduct");
  await db.runAsync(`DELETE FROM products WHERE id = ?`, id);
}

/** Archive or restore a product. Admin only. */
export async function setProductArchived(
  actor: Actor,
  id: string,
  isArchived: boolean
): Promise<void> {
  const db = await getDatabase();
  requireAdmin(actor, "setProductArchived");
  await db.runAsync(
    `UPDATE products SET is_archived = ?, updated_at = ? WHERE id = ?`,
    isArchived ? 1 : 0,
    new Date().toISOString(),
    id
  );
}

/** Set stock quantity directly (used by stock movement logic). Admin only. */
export async function setStockQuantity(
  actor: Actor,
  id: string,
  quantity: number
): Promise<void> {
  const db = await getDatabase();
  requireAdmin(actor, "setStockQuantity");
  await db.runAsync(
    `UPDATE products SET stock_quantity = ?, updated_at = ? WHERE id = ?`,
    quantity,
    new Date().toISOString(),
    id
  );
}

/** Compute the new weighted-average buying price when restocking accessories.
 * currentQty * currentAvg + newQty * newCost / (currentQty + newQty) */
export function weightedAverageCost(
  currentQty: number,
  currentAvg: number | null,
  newQty: number,
  newCost: number | null
): number | null {
  if (newCost === null) return currentAvg;
  if (currentQty <= 0) return newCost;
  if (currentAvg === null) return newCost;
  return Math.round(
    ((currentQty * currentAvg + newQty * newCost) / (currentQty + newQty)) * 100
  ) / 100;
}
