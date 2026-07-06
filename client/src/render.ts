import { api, ApiError } from "./api";
import { store } from "./state";
import { showToast } from "./toast";
import type { Task } from "./types";

const list = document.getElementById("task-list") as HTMLUListElement;
const emptyState = document.getElementById("empty-state") as HTMLParagraphElement;
const counter = document.getElementById("task-counter") as HTMLSpanElement;

async function toggleTask(task: Task): Promise<void> {
  try {
    const updated = await api.update(task.id, { completed: !task.completed });
    store.upsertTask(updated);
  } catch (err) {
    showToast(err instanceof ApiError ? err.message : "No se pudo actualizar la tarea", "error");
  }
}

async function deleteTask(task: Task): Promise<void> {
  try {
    await api.remove(task.id);
    store.removeTask(task.id);
  } catch (err) {
    showToast(err instanceof ApiError ? err.message : "No se pudo eliminar la tarea", "error");
  }
}

async function renameTask(task: Task, title: string): Promise<void> {
  const trimmed = title.trim();
  if (!trimmed || trimmed === task.title) return;
  try {
    const updated = await api.update(task.id, { title: trimmed });
    store.upsertTask(updated);
  } catch (err) {
    showToast(err instanceof ApiError ? err.message : "No se pudo renombrar la tarea", "error");
  }
}

function startEditing(li: HTMLLIElement, span: HTMLSpanElement, task: Task): void {
  const input = document.createElement("input");
  input.type = "text";
  input.className = "edit-input";
  input.value = task.title;
  li.replaceChild(input, span);
  input.focus();
  input.select();

  const finish = (commit: boolean): void => {
    if (commit) void renameTask(task, input.value);
    render();
  };

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") finish(true);
    if (e.key === "Escape") finish(false);
  });
  input.addEventListener("blur", () => finish(true));
}

function createTaskElement(task: Task): HTMLLIElement {
  const li = document.createElement("li");
  li.className = "task" + (task.completed ? " completed" : "");

  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = task.completed;
  checkbox.setAttribute("aria-label", `Marcar "${task.title}" como completada`);
  checkbox.addEventListener("change", () => void toggleTask(task));

  const span = document.createElement("span");
  span.textContent = task.title;
  span.tabIndex = 0;
  span.title = "Doble clic para editar";
  span.addEventListener("dblclick", () => startEditing(li, span, task));

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "delete";
  deleteBtn.textContent = "✕";
  deleteBtn.setAttribute("aria-label", `Eliminar "${task.title}"`);
  deleteBtn.addEventListener("click", () => void deleteTask(task));

  li.append(checkbox, span, deleteBtn);
  return li;
}

export function render(): void {
  const filtered = store.getFilteredTasks();
  const all = store.getTasks();

  list.innerHTML = "";
  for (const task of filtered) {
    list.appendChild(createTaskElement(task));
  }

  emptyState.textContent =
    filtered.length === 0 && all.length > 0
      ? "No hay tareas que coincidan con este filtro."
      : "No hay tareas todavía. ¡Añade la primera!";
  emptyState.hidden = filtered.length > 0;

  const pending = all.filter((t) => !t.completed).length;
  counter.textContent = `${pending} ${pending === 1 ? "tarea pendiente" : "tareas pendientes"}`;
}
