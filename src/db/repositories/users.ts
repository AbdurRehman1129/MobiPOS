/**
 * Repository for users — admin and cashier accounts with PIN authentication.
 */

import { getDatabase } from "@/db/connection";
import { User } from "@/types";

export function mapUserRow(row: Record<string, unknown>): User {
  return {
    id: row.id as string,
    username: row.username as string,
    role: row.role as User["role"],
    pinHash: (row.pin_hash as string) ?? null,
    isActive: (row.is_active as number) === 1,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** Get a user by ID. */
export async function getUserById(id: string): Promise<User | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM users WHERE id = ?`,
    id
  );
  return row ? mapUserRow(row) : null;
}

/** Get a user by username. */
export async function getUserByUsername(username: string): Promise<User | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM users WHERE username = ?`,
    username
  );
  return row ? mapUserRow(row) : null;
}

/** Create a new user. */
export async function createUser(user: {
  id: string;
  username: string;
  role: User["role"];
  pinHash: string | null;
}): Promise<User> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO users (id, username, role, pin_hash, is_active) VALUES (?, ?, ?, ?, 1)`,
    user.id,
    user.username,
    user.role,
    user.pinHash
  );
  const created = await getUserById(user.id);
  if (!created) throw new Error("Failed to create user");
  return created;
}

/** Update a user's PIN hash. */
export async function updateUserPin(id: string, pinHash: string | null): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE users SET pin_hash = ?, updated_at = ? WHERE id = ?`,
    pinHash,
    new Date().toISOString(),
    id
  );
}

/** Set a user active/inactive. */
export async function setUserActive(id: string, isActive: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE users SET is_active = ?, updated_at = ? WHERE id = ?`,
    isActive ? 1 : 0,
    new Date().toISOString(),
    id
  );
}

/** List all active users. */
export async function listUsers(): Promise<User[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM users ORDER BY username ASC`
  );
  return rows.map(mapUserRow);
}
