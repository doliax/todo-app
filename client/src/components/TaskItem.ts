import { h } from "preact";
import { useState } from "preact/hooks";
import htm from "htm";
import { ApiError, api } from "../api";
import { openTaskDetail } from "../state/taskDetail";
import { removeTask, upsertTask } from "../state/tasks";
import { showToast } from "../toast";
import type { Task } from "../types";
import { PriorityBadge } from "./PriorityBadge";

const html = htm.bind(h);

interface Props {
  task: Task;
}

function isOverdue(task: Task): boolean {
  if (!task.dueDate || task.completed) return false;
  return task.dueDate < new Date().toISOString().slice(0, 10);
}

export function TaskItem({ task }: Props) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task.title);

  async function toggle() {
    try {
      const updated = await api.tasks.update(task.id, { completed: !task.completed });
      upsertTask(updated);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo actualizar la tarea", "error");
    }
  }

  async function remove() {
    try {
      await api.tasks.remove(task.id);
      removeTask(task.id);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo eliminar la tarea", "error");
    }
  }

  async function commitRename() {
    setEditing(false);
    const trimmed = draft.trim();
    if (!trimmed || trimmed === task.title) return;
    try {
      const updated = await api.tasks.update(task.id, { title: trimmed });
      upsertTask(updated);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo renombrar la tarea", "error");
    }
  }

  return html`
    <li class="task task--priority-${task.priority} ${task.completed ? "completed" : ""}">
      <input
        type="checkbox"
        checked=${task.completed}
        aria-label='Marcar "${task.title}" como completada'
        onChange=${toggle}
      />
      ${editing
        ? html`<input
            class="edit-input"
            value=${draft}
            onInput=${(e: InputEvent) => setDraft((e.target as HTMLInputElement).value)}
            onBlur=${commitRename}
            onKeyDown=${(e: KeyboardEvent) => {
              if (e.key === "Enter") void commitRename();
              if (e.key === "Escape") setEditing(false);
            }}
          />`
        : html`<span
            tabIndex="0"
            title="Doble clic para editar"
            ondblclick=${() => {
              setDraft(task.title);
              setEditing(true);
            }}
            >${task.title}</span
          >`}
      <button
        class="details"
        aria-label='Ver detalles de "${task.title}"'
        onClick=${() => void openTaskDetail(task.id)}
      >
        ⋯
      </button>
      <button class="delete" aria-label='Eliminar "${task.title}"' onClick=${remove}>✕</button>
      <div class="task-meta">
        <${PriorityBadge} priority=${task.priority} />
        ${task.dueDate
          ? html`<span class="due-date ${isOverdue(task) ? "overdue" : ""}">${task.dueDate}</span>`
          : null}
        ${task.tags.length > 0
          ? html`<span class="task-tags">
              ${task.tags.map(
                (tag) => html`<span class="tag-chip" key=${tag.id}>${tag.name}</span>`,
              )}
            </span>`
          : null}
      </div>
    </li>
  `;
}
