/**
 * Repository for customers (Khata / Udhaar ledger parties).
 * Customers are optional for cash sales and required for credit sales.
 */

import { randomUUID } from "expo-crypto";

import { getDatabase } from "@/db/connection";

export interface Customer {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  createdAt: string;
  updatedAt: string;
}

export function mapCustomerRow(row: Record<string, unknown>): Customer {
  return {
    id: row.id as string,
    name: row.name as string,
    phone: (row.phone as string) ?? null,
    address: (row.address as string) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** Create a new customer. */
export async function createCustomer(params: {
  name: string;
  phone?: string | null;
  address?: string | null;
}): Promise<Customer> {
  const db = await getDatabase();
  const id = randomUUID();
  await db.runAsync(
    `INSERT INTO customers (id, name, phone, address) VALUES (?, ?, ?, ?)`,
    id,
    params.name,
    params.phone ?? null,
    params.address ?? null
  );
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM customers WHERE id = ?`,
    id
  );
  if (!row) throw new Error("Failed to create customer");
  return mapCustomerRow(row);
}

/** Get a customer by ID. */
export async function getCustomerById(id: string): Promise<Customer | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM customers WHERE id = ?`,
    id
  );
  return row ? mapCustomerRow(row) : null;
}

/** List all customers, newest first. */
export async function listCustomers(): Promise<Customer[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM customers ORDER BY name ASC`
  );
  return rows.map(mapCustomerRow);
}

/** Search customers by name or phone. */
export async function searchCustomers(query: string): Promise<Customer[]> {
  const db = await getDatabase();
  const like = `%${query}%`;
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM customers
     WHERE name LIKE ? OR phone LIKE ?
     ORDER BY name ASC
     LIMIT 50`,
    like, like
  );
  return rows.map(mapCustomerRow);
}

/** Update a customer. */
export async function updateCustomer(
  id: string,
  updates: Partial<{ name: string; phone: string | null; address: string | null }>
): Promise<void> {
  const db = await getDatabase();
  const fields: string[] = [];
  const values: (string | null)[] = [];

  if (updates.name !== undefined) { fields.push("name = ?"); values.push(updates.name); }
  if (updates.phone !== undefined) { fields.push("phone = ?"); values.push(updates.phone); }
  if (updates.address !== undefined) { fields.push("address = ?"); values.push(updates.address); }

  if (fields.length === 0) return;

  fields.push("updated_at = ?");
  values.push(new Date().toISOString());
  values.push(id);

  await db.runAsync(`UPDATE customers SET ${fields.join(", ")} WHERE id = ?`, ...values);
}
