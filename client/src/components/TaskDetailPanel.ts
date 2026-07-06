import { h } from "preact";
import htm from "htm";
import { ApiError, api } from "../api";
import { closeTaskDetail, openTaskId } from "../state/taskDetail";
import { tasks, upsertTask } from "../state/tasks";
import { showToast } from "../toast";
import type { Priority } from "../types";
import { DueDatePicker } from "./DueDatePicker";
import { SubtaskList } from "./SubtaskList";
import { TagInput } from "./TagInput";

const html = htm.bind(h);

export function TaskDetailPanel() {
  const taskId = openTaskId.value;
  const task = tasks.value.find((t) => t.id === taskId);

  if (taskId === null || !task) return null;

  async function updatePriority(priority: Priority) {
    try {
      const updated = await api.tasks.update(task!.id, { priority });
      upsertTask(updated);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "No se pudo actualizar la prioridad",
        "error",
      );
    }
  }

  async function updateDueDate(dueDate: string | null) {
    try {
      const updated = await api.tasks.update(task!.id, { dueDate });
      upsertTask(updated);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "No se pudo actualizar la fecha límite",
        "error",
      );
    }
  }

  return html`
    <div class="task-detail-overlay" onClick=${closeTaskDetail}>
      <aside
        class="task-detail-panel"
        aria-label="Detalles de la tarea"
        onClick=${(e: Event) => e.stopPropagation()}
      >
        <header class="task-detail-header">
          <h2>${task.title}</h2>
          <button class="close-panel" aria-label="Cerrar detalles" onClick=${closeTaskDetail}>
            ✕
          </button>
        </header>

        <div class="task-detail-field">
          <label for="detail-priority">Prioridad</label>
          <select
            id="detail-priority"
            value=${task.priority}
            onChange=${(e: Event) =>
              void updatePriority((e.target as HTMLSelectElement).value as Priority)}
          >
            <option value="low">Baja</option>
            <option value="medium">Media</option>
            <option value="high">Alta</option>
            <option value="urgent">Urgente</option>
          </select>
        </div>

        <div class="task-detail-field">
          <label for="detail-due-date">Fecha límite</label>
          <${DueDatePicker} value=${task.dueDate} onChange=${updateDueDate} />
        </div>

        <div class="task-detail-field">
          <label>Etiquetas</label>
          <${TagInput} task=${task} />
        </div>

        <div class="task-detail-field">
          <label>Subtareas</label>
          <${SubtaskList} taskId=${task.id} />
        </div>
      </aside>
    </div>
  `;
}
