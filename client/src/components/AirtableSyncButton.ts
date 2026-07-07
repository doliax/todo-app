import { h } from "preact";
import { useState } from "preact/hooks";
import htm from "htm";
import { ApiError, api } from "../api";
import { airtableConfigured } from "../state/integrations";
import { currentProject } from "../state/projects";
import { showToast } from "../toast";

const html = htm.bind(h);

export function AirtableSyncButton() {
  const [syncing, setSyncing] = useState(false);
  const project = currentProject.value;

  if (!airtableConfigured.value || !project) return null;

  async function sync() {
    if (syncing) return;
    setSyncing(true);
    try {
      const { exported } = await api.integrations.exportToAirtable(project!.id);
      showToast(
        exported === 1 ? "1 tarea exportada a Airtable" : `${exported} tareas exportadas a Airtable`,
      );
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "No se pudo exportar a Airtable",
        "error",
      );
    } finally {
      setSyncing(false);
    }
  }

  return html`
    <button
      id="airtable-sync"
      type="button"
      class=${syncing ? "syncing" : ""}
      disabled=${syncing}
      onClick=${() => void sync()}
      title="Exportar el proyecto a Airtable"
      aria-label="Exportar el proyecto a Airtable"
    >
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
        <path
          d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  `;
}
