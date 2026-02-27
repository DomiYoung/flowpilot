import Database from "@tauri-apps/plugin-sql";
import type { Preference } from "@/types/database";

let dbPromise: Promise<Database> | null = null;

const DB_URL = "sqlite:flowpilot.db";

export async function getDb(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = Database.load(DB_URL);
  }

  return dbPromise;
}

export async function execute(query: string, bindValues: unknown[] = []): Promise<void> {
  const db = await getDb();
  await db.execute(query, bindValues);
}

export async function query<T>(sql: string, bindValues: unknown[] = []): Promise<T[]> {
  const db = await getDb();
  const rows = await db.select<T[]>(sql, bindValues);
  return rows;
}

export async function runMigrations(): Promise<void> {
  const db = await getDb();
  await db.close();
  dbPromise = Database.load(DB_URL);
  await dbPromise;
}

export async function getPreference(key: string): Promise<Preference | null> {
  const rows = await query<Preference>(
    "SELECT key, value, updated_at FROM preferences WHERE key = ? LIMIT 1",
    [key],
  );

  return rows[0] ?? null;
}

export async function setPreference(key: string, value: string): Promise<void> {
  await execute(
    `INSERT INTO preferences (key, value, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET
       value = excluded.value,
       updated_at = datetime('now')`,
    [key, value],
  );
}
