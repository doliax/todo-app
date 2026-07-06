import { h } from "preact";
import { useState } from "preact/hooks";
import htm from "htm";
import { ApiError, api } from "../api";
import { currentProjectId } from "../state/projects";
import { upsertTask } from "../state/tasks";
import { showToast } from "../toast";

const html = htm.bind(h);

export function TaskForm() {
  const [title, setTitle] = useState("");

  async function handleSubmit(e: Event) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || currentProjectId.value === null) return;
    try {
      const task = await api.tasks.create(currentProjectId.value, trimmed);
      upsertTask(task);
      setTitle("");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo crear la tarea", "error");
    }
  }

  return html`
    <form id="task-form" aria-label="Añadir nueva tarea" onSubmit=${handleSubmit}>
      <input
        id="task-input"
        type="text"
        placeholder="¿Qué necesitas hacer?"
        autocomplete="off"
        maxlength="200"
        aria-label="Título de la nueva tarea"
        value=${title}
        onInput=${(e: InputEvent) => setTitle((e.target as HTMLInputElement).value)}
      />
      <button type="submit">Añadir</button>
    </form>
  `;
}
