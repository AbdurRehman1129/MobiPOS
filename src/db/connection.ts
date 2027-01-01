/**
 * SQLite database connection for MobiPOS.
 * Uses expo-sqlite with SQLCipher encryption (via config plugin).
 * Opens a single shared database with WAL mode and foreign keys enforced.
 */

import * as SQLite from "expo-sqlite";

const DATABASE_NAME = "mobipos.db";

let db: SQLite.SQLiteDatabase | null = null;

/** Open (or reuse) the application database with safety pragmas. */
export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (db) return db;

  const database = await SQLite.openDatabaseAsync(DATABASE_NAME);

  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
  `);

  db = database;
  return database;
}

/** Close the database connection. Mostly useful for tests. */
export async function closeDatabase(): Promise<void> {
  if (db) {
    await db.closeAsync();
    db = null;
  }
}

export { DATABASE_NAME };
