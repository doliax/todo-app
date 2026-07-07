import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import htm from "htm";
import { ApiError } from "../api";
import { loadIntegrations } from "../state/integrations";
import { loadProjects } from "../state/projects";
import { loadTasks } from "../state/tasks";
import { showToast } from "../toast";
import { Sidebar } from "./Sidebar";
import { TaskApp } from "./TaskApp";

const html = htm.bind(h);

export function Dashboard() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      void loadIntegrations();
      try {
        await loadProjects();
        await loadTasks();
      } catch (err) {
        showToast(
          err instanceof ApiError ? err.message : "No se pudo cargar la aplicación",
          "error",
        );
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return html`
    <div class="app-shell">
      <${Sidebar} />
      <div class="main-content">
        ${loading ? html`<p class="loading">Cargando…</p>` : html`<${TaskApp} />`}
      </div>
    </div>
  `;
}
