import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createRequire } from "node:module";
import type { DatabaseSync as DatabaseSyncType } from "node:sqlite";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

// node:sqlite es experimental y aún no lo reconocen los resolutores de Vite/vite-node,
// así que se carga con createRequire para evitar el análisis estático de módulos ESM.
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as {
  DatabaseSync: typeof DatabaseSyncType;
};

let db: DatabaseSyncType | undefined;

function runMigrations(database: DatabaseSyncType): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      completed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
}

export function getDb(): DatabaseSyncType {
  if (db) return db;

  if (env.DB_PATH !== ":memory:") {
    mkdirSync(dirname(env.DB_PATH), { recursive: true });
  }

  db = new DatabaseSync(env.DB_PATH);
  db.exec("PRAGMA foreign_keys = ON;");
  runMigrations(db);
  logger.info({ dbPath: env.DB_PATH }, "Base de datos inicializada");
  return db;
}

export function closeDb(): void {
  db?.close();
  db = undefined;
}
