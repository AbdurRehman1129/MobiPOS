/**
 * Repository for audit_logs — append-only record of sensitive operations.
 */

import { randomUUID } from "expo-crypto";
import { getDatabase } from "@/db/connection";

export interface AuditLogEntry {
  id: string;
  userId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: string | null;
  createdAt: string;
}

export function mapAuditLogRow(row: Record<string, unknown>): AuditLogEntry {
  return {
    id: row.id as string,
    userId: (row.user_id as string) ?? null,
    action: row.action as string,
    entityType: row.entity_type as string,
    entityId: (row.entity_id as string) ?? null,
    metadata: (row.metadata as string) ?? null,
    createdAt: row.created_at as string,
  };
}

/** Write an audit log entry. */
export async function writeAuditLog(params: {
  userId: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown> | null;
}): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO audit_logs (id, user_id, action, entity_type, entity_id, metadata) VALUES (?, ?, ?, ?, ?, ?)`,
    randomUUID(),
    params.userId,
    params.action,
    params.entityType,
    params.entityId ?? null,
    params.metadata ? JSON.stringify(params.metadata) : null
  );
}

/** List recent audit log entries. */
export async function listAuditLogs(limit = 100): Promise<AuditLogEntry[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?`,
    limit
  );
  return rows.map(mapAuditLogRow);
}
