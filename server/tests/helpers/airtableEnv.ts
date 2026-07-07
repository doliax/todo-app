import { env } from "../../src/config/env.js";

type AirtableEnv = Pick<typeof env, "AIRTABLE_TOKEN" | "AIRTABLE_BASE_ID" | "AIRTABLE_TABLE">;

// Snapshot al cargar el módulo. No hay inyección de configuración (los tests
// mutan `env` directamente), así que centralizar el set/restore aquí evita
// que un reset olvidado en un afterEach contamine al resto del fichero.
const original: AirtableEnv = {
  AIRTABLE_TOKEN: env.AIRTABLE_TOKEN,
  AIRTABLE_BASE_ID: env.AIRTABLE_BASE_ID,
  AIRTABLE_TABLE: env.AIRTABLE_TABLE,
};

export function stubAirtableEnv(overrides: Partial<AirtableEnv> = {}): void {
  Object.assign(
    env,
    {
      AIRTABLE_TOKEN: "pat-test-token",
      AIRTABLE_BASE_ID: "appTestBase",
      AIRTABLE_TABLE: "Tasks",
    },
    overrides,
  );
}

export function resetAirtableEnv(): void {
  Object.assign(env, original);
}
