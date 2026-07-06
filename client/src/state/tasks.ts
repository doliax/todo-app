import { computed, signal } from "@preact/signals";
import { api, type TaskFilters } from "../api";
import type { Filter, Priority, Task } from "../types";
import { currentProjectId } from "./projects";

export const tasks = signal<Task[]>([]);
export const filter = signal<Filter>("all");

export const searchQuery = signal("");
export const priorityFilter = signal<Priority | "">("");
export const tagFilter = signal("");
export const sortBy = signal<NonNullable<TaskFilters["sort"]>>("createdAt");
export const sortOrder = signal<NonNullable<TaskFilters["order"]>>("desc");

export const filteredTasks = computed(() => {
  switch (filter.value) {
    case "active":
      return tasks.value.filter((t) => !t.completed);
    case "completed":
      return tasks.value.filter((t) => t.completed);
    default:
      return tasks.value;
  }
});

export async function loadTasks(): Promise<void> {
  const projectId = currentProjectId.value;
  if (projectId === null) return;
  tasks.value = await api.tasks.list(projectId, {
    q: searchQuery.value || undefined,
    priority: priorityFilter.value || undefined,
    tag: tagFilter.value || undefined,
    sort: sortBy.value,
    order: sortOrder.value,
  });
}

export function upsertTask(task: Task): void {
  const index = tasks.value.findIndex((t) => t.id === task.id);
  tasks.value =
    index === -1 ? [...tasks.value, task] : tasks.value.map((t) => (t.id === task.id ? task : t));
}

export function removeTask(id: number): void {
  tasks.value = tasks.value.filter((t) => t.id !== id);
}

export async function clearCompleted(): Promise<void> {
  const completed = tasks.value.filter((t) => t.completed);
  await Promise.allSettled(
    completed.map(async (task) => {
      await api.tasks.remove(task.id);
      removeTask(task.id);
    }),
  );
}
