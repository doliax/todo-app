import { getDb } from "../../src/db/index.js";

export function resetDb(): void {
  getDb().exec(`
    DELETE FROM tasks;
    DELETE FROM projects;
    DELETE FROM sessions;
    DELETE FROM users;
  `);
}
