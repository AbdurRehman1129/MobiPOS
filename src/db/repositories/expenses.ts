/**
 * Repository for expenses — shop operating expenses (rent, electricity,
 * salaries, transport, repairs, packaging, misc).
 */

import { randomUUID } from "expo-crypto";

import { Role } from "@/types";
import { getDatabase } from "@/db/connection";
import { writeAuditLog } from "@/db/repositories/audit-log";
import { requireAdmin } from "@/lib/permissions";

export interface Actor {
  userId: string;
  role: Role;
}

export type ExpenseCategory =
  | "rent"
  | "electricity"
  | "salaries"
  | "transport"
  | "repairs"
  | "packaging"
  | "misc";

export interface Expense {
  id: string;
  category: ExpenseCategory;
  amount: number; // minor units
  description: string | null;
  expenseDate: string;
  receiptImageUri: string | null;
  createdAt: string;
  updatedAt: string;
}

export function mapExpenseRow(row: Record<string, unknown>): Expense {
  return {
    id: row.id as string,
    category: row.category as ExpenseCategory,
    amount: (row.amount as number) ?? 0,
    description: (row.description as string) ?? null,
    expenseDate: row.expense_date as string,
    receiptImageUri: (row.receipt_image_uri as string) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** Create a new expense (admin only). */
export async function createExpense(
  actor: Actor,
  params: {
    category: ExpenseCategory;
    amount: number;
    description?: string | null;
    expenseDate: string;
    receiptImageUri?: string | null;
    userId: string;
  }
): Promise<Expense> {
  requireAdmin(actor, "createExpense");
  const db = await getDatabase();
  const id = randomUUID();
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO expenses (id, category, amount, description, expense_date, receipt_image_uri, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    params.category,
    params.amount,
    params.description ?? null,
    params.expenseDate,
    params.receiptImageUri ?? null,
    now,
    now
  );

  await writeAuditLog({
    userId: params.userId,
    action: "expense",
    entityType: "expense",
    entityId: id,
    metadata: { category: params.category, amount: params.amount },
  });

  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM expenses WHERE id = ?`,
    id
  );
  if (!row) throw new Error("Failed to create expense");
  return mapExpenseRow(row);
}

/** Get an expense by ID. */
export async function getExpenseById(id: string): Promise<Expense | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM expenses WHERE id = ?`,
    id
  );
  return row ? mapExpenseRow(row) : null;
}

/** List all expenses, newest first. Optionally filter by category. */
export async function listExpenses(category?: ExpenseCategory | null): Promise<Expense[]> {
  const db = await getDatabase();
  if (category) {
    const rows = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM expenses WHERE category = ? ORDER BY expense_date DESC, created_at DESC`,
      category
    );
    return rows.map(mapExpenseRow);
  }
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM expenses ORDER BY expense_date DESC, created_at DESC`
  );
  return rows.map(mapExpenseRow);
}

/** Total expenses within a date range (inclusive), optionally by category. */
export async function totalExpenses(
  fromDate: string,
  toDate: string,
  category?: ExpenseCategory | null
): Promise<number> {
  const db = await getDatabase();
  if (category) {
    const row = await db.getFirstAsync<{ total: number }>(
      `SELECT COALESCE(SUM(amount), 0) AS total FROM expenses
       WHERE expense_date >= ? AND expense_date <= ? AND category = ?`,
      fromDate, toDate, category
    );
    return (row?.total ?? 0) as number;
  }
  const row = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS total FROM expenses
     WHERE expense_date >= ? AND expense_date <= ?`,
    fromDate, toDate
  );
  return (row?.total ?? 0) as number;
}

/** Update an expense (admin only). */
export async function updateExpense(
  actor: Actor,
  id: string,
  updates: Partial<{
    category: ExpenseCategory;
    amount: number;
    description: string | null;
    expenseDate: string;
    receiptImageUri: string | null;
  }>
): Promise<void> {
  requireAdmin(actor, "updateExpense");
  const db = await getDatabase();
  const fields: string[] = [];
  const values: (string | number | null)[] = [];

  if (updates.category !== undefined) { fields.push("category = ?"); values.push(updates.category); }
  if (updates.amount !== undefined) { fields.push("amount = ?"); values.push(updates.amount); }
  if (updates.description !== undefined) { fields.push("description = ?"); values.push(updates.description); }
  if (updates.expenseDate !== undefined) { fields.push("expense_date = ?"); values.push(updates.expenseDate); }
  if (updates.receiptImageUri !== undefined) { fields.push("receipt_image_uri = ?"); values.push(updates.receiptImageUri); }

  if (fields.length === 0) return;

  fields.push("updated_at = ?");
  values.push(new Date().toISOString());
  values.push(id);

  await db.runAsync(`UPDATE expenses SET ${fields.join(", ")} WHERE id = ?`, ...values);
}

/** Delete an expense (admin only). */
export async function deleteExpense(actor: Actor, id: string): Promise<void> {
  requireAdmin(actor, "deleteExpense");
  const db = await getDatabase();
  await db.runAsync(`DELETE FROM expenses WHERE id = ?`, id);
}
