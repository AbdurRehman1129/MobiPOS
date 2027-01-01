/**
 * Repository for product categories.
 */

import * as SQLite from "expo-sqlite";

import { getDatabase } from "@/db/connection";
import { Role } from "@/types";
import { Category } from "@/types/product";
import { requireAdmin } from "@/lib/permissions";

export interface Actor {
  userId: string;
  role: Role;
}

export function mapCategoryRow(row: Record<string, unknown>): Category {
  return {
    id: row.id as string,
    name: row.name as string,
    description: (row.description as string) ?? null,
    isArchived: (row.is_archived as number) === 1,
    sortOrder: (row.sort_order as number) ?? 0,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** List all non-archived categories, ordered by sort_order then name. */
export async function listCategories(): Promise<Category[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM categories WHERE is_archived = 0 ORDER BY sort_order ASC, name ASC`
  );
  return rows.map(mapCategoryRow);
}

/** List all categories including archived. */
export async function listAllCategories(): Promise<Category[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM categories ORDER BY is_archived ASC, sort_order ASC, name ASC`
  );
  return rows.map(mapCategoryRow);
}

/** Get a category by ID. */
export async function getCategoryById(id: string): Promise<Category | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM categories WHERE id = ?`,
    id
  );
  return row ? mapCategoryRow(row) : null;
}

/** Create a new category (admin only). */
export async function createCategory(
  actor: Actor,
  category: {
    id: string;
    name: string;
    description?: string | null;
    sortOrder?: number;
  }
): Promise<Category> {
  requireAdmin(actor, "createCategory");
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO categories (id, name, description, is_archived, sort_order)
     VALUES (?, ?, ?, 0, ?)`,
    category.id,
    category.name,
    category.description ?? null,
    category.sortOrder ?? 0
  );
  const created = await getCategoryById(category.id);
  if (!created) throw new Error("Failed to create category");
  return created;
}

/** Update a category (admin only). */
export async function updateCategory(
  actor: Actor,
  id: string,
  updates: {
    name?: string;
    description?: string | null;
    sortOrder?: number;
  }): Promise<void> {
  const db = await getDatabase();
  requireAdmin(actor, "updateCategory");
  const fields: string[] = [];
  const values: (string | number | null)[] = [];

  if (updates.name !== undefined) {
    fields.push("name = ?");
    values.push(updates.name);
  }
  if (updates.description !== undefined) {
    fields.push("description = ?");
    values.push(updates.description);
  }
  if (updates.sortOrder !== undefined) {
    fields.push("sort_order = ?");
    values.push(updates.sortOrder);
  }
  fields.push("updated_at = ?");
  values.push(new Date().toISOString());
  values.push(id);

  await db.runAsync(
    `UPDATE categories SET ${fields.join(", ")} WHERE id = ?`,
    ...values
  );
}

/** Archive or restore a category (admin only). */
export async function setCategoryArchived(
  actor: Actor,
  id: string,
  isArchived: boolean
): Promise<void> {
  const db = await getDatabase();
  requireAdmin(actor, "setCategoryArchived");
  await db.runAsync(
    `UPDATE categories SET is_archived = ?, updated_at = ? WHERE id = ?`,
    isArchived ? 1 : 0,
    new Date().toISOString(),
    id
  );
}

/** Delete a category (only if no products reference it). Admin only. */
export async function deleteCategory(actor: Actor, id: string): Promise<void> {
  const db = await getDatabase();
  requireAdmin(actor, "deleteCategory");
  await db.runAsync(`DELETE FROM categories WHERE id = ?`, id);
}

/** Count products in a category (used to guard archive/delete). */
export async function countProductsInCategory(categoryId: string): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) AS count FROM products WHERE category_id = ? AND is_archived = 0`,
    categoryId
  );
  return row?.count ?? 0;
}
