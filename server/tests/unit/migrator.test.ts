import { createRequire } from "node:module";
import type { DatabaseSync as DatabaseSyncType } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";
import type { Migration } from "../../src/db/migrator.js";
import { runMigrations } from "../../src/db/migrator.js";

const { DatabaseSync } = createRequire(import.meta.url)("node:sqlite") as {
  DatabaseSync: typeof DatabaseSyncType;
};

describe("runMigrations", () => {
  let db: DatabaseSyncType;

  beforeEach(() => {
    db = new DatabaseSync(":memory:");
  });

  it("aplica las migraciones pendientes en orden y registra su versión", () => {
    const applied: number[] = [];
    const migrations: Migration[] = [
      { version: 2, name: "second", up: () => applied.push(2) },
      { version: 1, name: "first", up: () => applied.push(1) },
    ];

    runMigrations(db, migrations);

    expect(applied).toEqual([1, 2]);
    const rows = db.prepare("SELECT version FROM schema_migrations ORDER BY version").all();
    expect(rows).toEqual([{ version: 1 }, { version: 2 }]);
  });

  it("es idempotente: ejecutar dos veces no vuelve a aplicar migraciones ya registradas", () => {
    let runCount = 0;
    const migrations: Migration[] = [{ version: 1, name: "first", up: () => runCount++ }];

    runMigrations(db, migrations);
    runMigrations(db, migrations);

    expect(runCount).toBe(1);
  });

  it("revierte la transacción si una migración falla", () => {
    const migrations: Migration[] = [
      {
        version: 1,
        name: "failing",
        up: (database) => {
          database.exec("CREATE TABLE t (id INTEGER)");
          throw new Error("boom");
        },
      },
    ];

    expect(() => runMigrations(db, migrations)).toThrow("boom");

    const rows = db.prepare("SELECT version FROM schema_migrations").all();
    expect(rows).toEqual([]);
  });
});
