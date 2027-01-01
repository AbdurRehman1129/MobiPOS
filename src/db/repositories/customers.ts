/**
 * Repository for customers (Khata / Udhaar ledger parties).
 * Customers are optional for cash sales and required for credit sales.
 */

import { randomUUID } from "expo-crypto";

import { Role } from "@/types";
import { getDatabase } from "@/db/connection";
import { requireAdmin, requireRole } from "@/lib/permissions";

export interface Actor {
  userId: string;
  role: Role;
}

export interface Customer {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  outstandingBalance: number; // minor units, sum of unpaid sale dues
  createdAt: string;
  updatedAt: string;
}

export function mapCustomerRow(row: Record<string, unknown>): Customer {
  return {
    id: row.id as string,
    name: row.name as string,
    phone: (row.phone as string) ?? null,
    address: (row.address as string) ?? null,
    outstandingBalance: (row.outstanding_balance as number) ?? 0,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** Create a new customer (admin or cashier — needed for POS credit sales). */
export async function createCustomer(
  actor: Actor,
  params: {
    name: string;
    phone?: string | null;
    address?: string | null;
  }
): Promise<Customer> {
  requireRole(actor, ["admin", "cashier"], "createCustomer");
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
  return mapCustomerRow({ ...row, outstanding_balance: 0 });
}

/** Get a customer by ID. */
export async function getCustomerById(id: string): Promise<Customer | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT c.*, COALESCE(SUM(s.amount_due), 0) AS outstanding_balance
     FROM customers c
     LEFT JOIN sales s ON s.customer_id = c.id AND s.payment_status != 'paid'
     WHERE c.id = ?
     GROUP BY c.id`,
    id
  );
  return row ? mapCustomerRow(row) : null;
}

/** List all customers, newest first, with outstanding balance. */
export async function listCustomers(): Promise<Customer[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT c.*, COALESCE(SUM(s.amount_due), 0) AS outstanding_balance
     FROM customers c
     LEFT JOIN sales s ON s.customer_id = c.id AND s.payment_status != 'paid'
     GROUP BY c.id
     ORDER BY c.name ASC`
  );
  return rows.map(mapCustomerRow);
}

/** Search customers by name or phone, with outstanding balance. */
export async function searchCustomers(query: string): Promise<Customer[]> {
  const db = await getDatabase();
  const like = `%${query}%`;
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT c.*, COALESCE(SUM(s.amount_due), 0) AS outstanding_balance
     FROM customers c
     LEFT JOIN sales s ON s.customer_id = c.id AND s.payment_status != 'paid'
     WHERE c.name LIKE ? OR c.phone LIKE ?
     GROUP BY c.id
     ORDER BY c.name ASC
     LIMIT 50`,
    like, like
  );
  return rows.map(mapCustomerRow);
}

/** Update a customer (admin only). */
export async function updateCustomer(
  actor: Actor,
  id: string,
  updates: Partial<{ name: string; phone: string | null; address: string | null }>
): Promise<void> {
  requireAdmin(actor, "updateCustomer");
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
