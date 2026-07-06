import { h } from "preact";
import htm from "htm";
import { clearCompleted, filteredTasks, tasks } from "../state/tasks";
import { TaskItem } from "./TaskItem";

const html = htm.bind(h);

export function TaskList() {
  const filtered = filteredTasks.value;
  const all = tasks.value;
  const pending = all.filter((t) => !t.completed).length;

  return html`
    <ul id="task-list" aria-live="polite">
      ${filtered.map((task) => html`<${TaskItem} key=${task.id} task=${task} />`)}
    </ul>
    <p class="empty-state" hidden=${filtered.length > 0}>
      ${filtered.length === 0 && all.length > 0
        ? "No hay tareas que coincidan con este filtro."
        : "No hay tareas todavía. ¡Añade la primera!"}
    </p>
    <footer class="app-footer">
      <span>${pending} ${pending === 1 ? "tarea pendiente" : "tareas pendientes"}</span>
      <button type="button" onClick=${() => void clearCompleted()}>Borrar completadas</button>
    </footer>
  `;
}
