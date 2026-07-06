import { h } from "preact";
import { useState } from "preact/hooks";
import htm from "htm";
import { ApiError } from "../api";
import { addSubtask, removeSubtask, subtasks, toggleSubtask } from "../state/taskDetail";
import { showToast } from "../toast";

const html = htm.bind(h);

interface Props {
  taskId: number;
}

export function SubtaskList({ taskId }: Props) {
  const [title, setTitle] = useState("");

  async function handleAdd(e: Event) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    try {
      await addSubtask(taskId, trimmed);
      setTitle("");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo crear la subtarea", "error");
    }
  }

  async function handleToggle(id: number, completed: boolean) {
    try {
      await toggleSubtask(id, completed);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "No se pudo actualizar la subtarea",
        "error",
      );
    }
  }

  async function handleRemove(id: number) {
    try {
      await removeSubtask(id);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo eliminar la subtarea", "error");
    }
  }

  return html`
    <div class="subtask-list">
      <ul>
        ${subtasks.value.map(
          (subtask) => html`
            <li key=${subtask.id} class="subtask ${subtask.completed ? "completed" : ""}">
              <input
                type="checkbox"
                checked=${subtask.completed}
                onChange=${() => void handleToggle(subtask.id, !subtask.completed)}
              />
              <span>${subtask.title}</span>
              <button
                class="delete"
                aria-label="Eliminar subtarea ${subtask.title}"
                onClick=${() => void handleRemove(subtask.id)}
              >
                ✕
              </button>
            </li>
          `,
        )}
      </ul>
      <form class="subtask-form" aria-label="Nueva subtarea" onSubmit=${handleAdd}>
        <input
          type="text"
          placeholder="Nueva subtarea"
          maxlength="200"
          aria-label="Título de la nueva subtarea"
          value=${title}
          onInput=${(e: InputEvent) => setTitle((e.target as HTMLInputElement).value)}
        />
        <button type="submit">Añadir</button>
      </form>
    </div>
  `;
}
