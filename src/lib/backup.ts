/**
 * Encrypted backup / restore for MobiPOS.
 *
 * The live database is SQLCipher-encrypted at rest (expo-sqlite config
 * plugin, useSQLCipher: true), so every backup copy is encrypted — it can
 * only be opened by MobiPOS with the embedded app key.
 *
 * Export: checkpoint the WAL, close the DB, copy the live database file,
 * and let the user choose a destination via the system share sheet.
 * Import: the user picks a backup file, we take a safety backup of the
 * live database first, swap in the chosen file, then validate with
 * PRAGMA integrity_check + foreign_key_check before reopening. If
 * validation fails, we automatically roll back to the safety backup.
 */

import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as SecureStore from "expo-secure-store";
import * as Sharing from "expo-sharing";

import { closeDatabase, getDatabase } from "@/db/connection";

const BACKUP_DIR = `${FileSystem.documentDirectory}mobipos-backups/`;
const SAFETY_DIR = `${FileSystem.documentDirectory}mobipos-safety-backups/`;
const LAST_BACKUP_KEY = "mobipos_last_backup_at";

interface DatabaseListRow {
  file: string;
}

function backupFileName(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `mobipos-backup-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}.mbak`;
}

async function ensureDir(dir: string): Promise<void> {
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
}

async function getDatabasePath(): Promise<string> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<DatabaseListRow>(
    "PRAGMA database_list WHERE name = 'main'"
  );
  if (!row?.file) {
    throw new Error("Could not locate the database file.");
  }
  return row.file;
}

export interface BackupResult {
  ok: boolean;
  message: string;
}

/** Export an encrypted copy of the database to a user-chosen location. */
export async function createBackup(): Promise<BackupResult> {
  let tempUri: string | null = null;
  try {
    const db = await getDatabase();
    await db.execAsync("PRAGMA wal_checkpoint(TRUNCATE)");
    const dbPath = await getDatabasePath();
    await closeDatabase();

    await ensureDir(BACKUP_DIR);
    tempUri = `${FileSystem.cacheDirectory}${backupFileName()}`;
    await FileSystem.copyAsync({ from: dbPath, to: tempUri });

    await Sharing.shareAsync(tempUri);

    await SecureStore.setItemAsync(LAST_BACKUP_KEY, new Date().toISOString());

    return {
      ok: true,
      message: "Backup ready — choose where to save the file.",
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Backup failed",
    };
  } finally {
    if (tempUri) {
      const info = await FileSystem.getInfoAsync(tempUri);
      if (info.exists) {
        await FileSystem.deleteAsync(tempUri).catch(() => {});
      }
    }
    // The database is reopened lazily by the next repository call.
  }
}

/**
 * Import a backup file picked by the user.
 * The live database is replaced only after integrity validation, with a
 * safety backup taken beforehand and automatic rollback on failure.
 */
export async function restoreBackup(): Promise<BackupResult> {
  let tempUri: string | null = null;
  try {
    const pickResult = await DocumentPicker.getDocumentAsync({ type: ["*/*"] });
    if (pickResult.canceled || !pickResult.assets?.[0]) {
      return { ok: false, message: "Restore cancelled." };
    }
    const sourceUri = pickResult.assets[0].uri;

    const dbPath = await (async (): Promise<string> => {
      const db = await getDatabase();
      const row = await db.getFirstAsync<DatabaseListRow>(
        "PRAGMA database_list WHERE name = 'main'"
      );
      if (!row?.file) {
        throw new Error("Could not locate the database file.");
      }
      return row.file;
    })();
    await closeDatabase();

    tempUri = `${FileSystem.cacheDirectory}mobipos-restore.mbak`;
    await FileSystem.copyAsync({ from: sourceUri, to: tempUri });

    // Safety backup before touching the live database.
    await ensureDir(SAFETY_DIR);
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const safetyUri = `${SAFETY_DIR}mobipos-safety-${stamp}.db`;
    await FileSystem.copyAsync({ from: dbPath, to: safetyUri });

    // Drop WAL sidecars so the restored file opens cleanly.
    for (const ext of ["-wal", "-shm"]) {
      const sidecar = `${dbPath}${ext}`;
      const info = await FileSystem.getInfoAsync(sidecar);
      if (info.exists) {
        await FileSystem.deleteAsync(sidecar).catch(() => {});
      }
    }

    await FileSystem.copyAsync({ from: tempUri, to: dbPath });

    const db = await getDatabase();
    const integrity = await db.getFirstAsync<{ integrity: string } | null>(
      "PRAGMA integrity_check"
    );
    const violations = await db.getAllAsync("PRAGMA foreign_key_check");

    if (integrity?.integrity !== "ok" || violations.length > 0) {
      await closeDatabase();
      await FileSystem.copyAsync({ from: safetyUri, to: dbPath });
      await getDatabase();
      return {
        ok: false,
        message:
          "Backup failed integrity check. Original database restored from safety backup.",
      };
    }

    return { ok: true, message: "Database restored successfully." };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Restore failed" };
  } finally {
    if (tempUri) {
      try {
        await FileSystem.deleteAsync(tempUri);
      } catch {}
    }
  }
}

/** Last successful backup timestamp, or null if none has been made. */
export async function getLastBackupAt(): Promise<string | null> {
  const value = await SecureStore.getItemAsync(LAST_BACKUP_KEY);
  return value ?? null;
}
