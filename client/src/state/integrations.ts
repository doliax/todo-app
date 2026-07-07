import { signal } from "@preact/signals";
import { api } from "../api";

export const airtableConfigured = signal(false);

export async function loadIntegrations(): Promise<void> {
  try {
    const status = await api.integrations.status();
    airtableConfigured.value = status.airtable.configured;
  } catch {
    // La integración es opcional: si el estado no se puede consultar,
    // simplemente se oculta el botón de exportación.
    airtableConfigured.value = false;
  }
}
