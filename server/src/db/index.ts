import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createRequire } from "node:module";
import type { DatabaseSync as DatabaseSyncType } from "node:sqlite";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";
import { migrations } from "./migrations/index.js";
import { runMigrations } from "./migrator.js";

// node:sqlite es experimental y aún no lo reconocen los resolutores de Vite/vite-node,
// así que se carga con createRequire para evitar el análisis estático de módulos ESM.
const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as {
  DatabaseSync: typeof DatabaseSyncType;
};

let db: DatabaseSyncType | undefined;

export function getDb(): DatabaseSyncType {
  if (db) return db;

  if (env.DB_PATH !== ":memory:") {
    mkdirSync(dirname(env.DB_PATH), { recursive: true });
  }

  db = new DatabaseSync(env.DB_PATH);
  db.exec("PRAGMA foreign_keys = ON;");
  runMigrations(db, migrations);
  logger.info({ dbPath: env.DB_PATH }, "Base de datos inicializada");
  return db;
}

export function closeDb(): void {
  db?.close();
  db = undefined;
}
