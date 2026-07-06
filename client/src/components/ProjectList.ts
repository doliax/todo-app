import { h } from "preact";
import htm from "htm";
import { ApiError } from "../api";
import { currentProjectId, deleteProject, projects, selectProject } from "../state/projects";
import { showToast } from "../toast";

const html = htm.bind(h);

async function handleDelete(e: Event, id: number, name: string): Promise<void> {
  e.stopPropagation();
  if (!confirm(`¿Eliminar el proyecto "${name}" y todas sus tareas?`)) return;
  try {
    await deleteProject(id);
  } catch (err) {
    showToast(err instanceof ApiError ? err.message : "No se pudo eliminar el proyecto", "error");
  }
}

export function ProjectList() {
  return html`
    <ul class="project-list">
      ${projects.value.map((project) => {
        const active = project.id === currentProjectId.value;
        return html`
          <li key=${project.id} class="project-item ${active ? "active" : ""}">
            <button
              class="project-select"
              aria-current=${active ? "true" : "false"}
              onClick=${() => void selectProject(project.id)}
            >
              ${project.name}
            </button>
            ${projects.value.length > 1
              ? html`<button
                  class="project-delete"
                  aria-label="Eliminar proyecto ${project.name}"
                  onClick=${(e: Event) => void handleDelete(e, project.id, project.name)}
                >
                  ✕
                </button>`
              : null}
          </li>
        `;
      })}
    </ul>
  `;
}
