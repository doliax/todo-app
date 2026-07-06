import "./style.css";
import { api, ApiError } from "./api";
import { render } from "./render";
import { store } from "./state";
import { initTheme } from "./theme";
import { showToast } from "./toast";
import type { Filter } from "./types";

const form = document.getElementById("task-form") as HTMLFormElement;
const input = document.getElementById("task-input") as HTMLInputElement;
const filterButtons = document.querySelectorAll<HTMLButtonElement>(".filter");
const clearCompletedBtn = document.getElementById("clear-completed") as HTMLButtonElement;
const themeToggle = document.getElementById("theme-toggle") as HTMLButtonElement;

initTheme(themeToggle);
store.subscribe(render);

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const title = input.value.trim();
  if (!title) return;

  try {
    const task = await api.create(title);
    store.upsertTask(task);
    input.value = "";
    input.focus();
  } catch (err) {
    showToast(err instanceof ApiError ? err.message : "No se pudo crear la tarea", "error");
  }
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter as Filter;
    store.setFilter(filter);
    filterButtons.forEach((b) => {
      b.classList.toggle("active", b === button);
      b.setAttribute("aria-selected", String(b === button));
    });
  });
});

clearCompletedBtn.addEventListener("click", async () => {
  const completed = store.getTasks().filter((t) => t.completed);
  await Promise.allSettled(
    completed.map(async (task) => {
      await api.remove(task.id);
      store.removeTask(task.id);
    }),
  );
});

async function loadTasks(): Promise<void> {
  try {
    const tasks = await api.list();
    store.setTasks(tasks);
  } catch (err) {
    showToast(err instanceof ApiError ? err.message : "No se pudieron cargar las tareas", "error");
  }
}

void loadTasks();
