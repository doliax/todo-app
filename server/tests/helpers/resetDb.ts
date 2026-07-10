import { getDb } from "../../src/db/index.js";

// Las zonas no se borran: son datos de referencia sembrados por la migración.
export function resetDb(): void {
  getDb().exec(`
    DELETE FROM zone_reviews;
    DELETE FROM listings;
    DELETE FROM sessions;
    DELETE FROM users;
  `);
}
