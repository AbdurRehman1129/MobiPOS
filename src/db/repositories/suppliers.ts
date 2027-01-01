/**
 * Repository for suppliers — parties we buy inventory from.
 */

import { randomUUID } from "expo-crypto";

import { Role } from "@/types";
import { getDatabase } from "@/db/connection";
import { requireAdmin } from "@/lib/permissions";

export interface Actor {
  userId: string;
  role: Role;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  contactPerson: string | null;
  createdAt: string;
  updatedAt: string;
}

export function mapSupplierRow(row: Record<string, unknown>): Supplier {
  return {
    id: row.id as string,
    name: row.name as string,
    phone: (row.phone as string) ?? null,
    address: (row.address as string) ?? null,
    contactPerson: (row.contact_person as string) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** Create a new supplier (admin only). */
export async function createSupplier(
  actor: Actor,
  params: {
    name: string;
    phone?: string | null;
    address?: string | null;
    contactPerson?: string | null;
  }
): Promise<Supplier> {
  requireAdmin(actor, "createSupplier");
  const db = await getDatabase();
  const id = randomUUID();
  await db.runAsync(
    `INSERT INTO suppliers (id, name, phone, address, contact_person) VALUES (?, ?, ?, ?, ?)`,
    id,
    params.name,
    params.phone ?? null,
    params.address ?? null,
    params.contactPerson ?? null
  );
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM suppliers WHERE id = ?`,
    id
  );
  if (!row) throw new Error("Failed to create supplier");
  return mapSupplierRow(row);
}

/** Get a supplier by ID. */
export async function getSupplierById(id: string): Promise<Supplier | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM suppliers WHERE id = ?`,
    id
  );
  return row ? mapSupplierRow(row) : null;
}

/** List all suppliers, newest first. */
export async function listSuppliers(): Promise<Supplier[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM suppliers ORDER BY name ASC`
  );
  return rows.map(mapSupplierRow);
}

/** Search suppliers by name or phone. */
export async function searchSuppliers(query: string): Promise<Supplier[]> {
  const db = await getDatabase();
  const like = `%${query}%`;
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM suppliers
     WHERE name LIKE ? OR phone LIKE ? OR contact_person LIKE ?
     ORDER BY name ASC
     LIMIT 50`,
    like, like, like
  );
  return rows.map(mapSupplierRow);
}

/** Update a supplier (admin only). */
export async function updateSupplier(
  actor: Actor,
  id: string,
  updates: Partial<{
    name: string;
    phone: string | null;
    address: string | null;
    contactPerson: string | null;
  }>
): Promise<void> {
  requireAdmin(actor, "updateSupplier");
  const db = await getDatabase();
  const fields: string[] = [];
  const values: (string | null)[] = [];

  if (updates.name !== undefined) { fields.push("name = ?"); values.push(updates.name); }
  if (updates.phone !== undefined) { fields.push("phone = ?"); values.push(updates.phone); }
  if (updates.address !== undefined) { fields.push("address = ?"); values.push(updates.address); }
  if (updates.contactPerson !== undefined) {
    fields.push("contact_person = ?");
    values.push(updates.contactPerson);
  }

  if (fields.length === 0) return;

  fields.push("updated_at = ?");
  values.push(new Date().toISOString());
  values.push(id);

  await db.runAsync(`UPDATE suppliers SET ${fields.join(", ")} WHERE id = ?`, ...values);
}

/** Archive (soft-delete) a supplier (admin only). */
export async function setSupplierArchived(
  actor: Actor,
  id: string,
  archived: boolean
): Promise<void> {
  requireAdmin(actor, "setSupplierArchived");
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE suppliers SET is_archived = ?, updated_at = ? WHERE id = ?`,
    archived ? 1 : 0,
    new Date().toISOString(),
    id
  );
}
