import { computed, signal } from "@preact/signals";
import { api } from "../api";
import type { Project } from "../types";
import { loadTasks } from "./tasks";

export const projects = signal<Project[]>([]);
export const currentProjectId = signal<number | null>(null);

export const currentProject = computed(
  () => projects.value.find((p) => p.id === currentProjectId.value) ?? null,
);

export async function loadProjects(): Promise<void> {
  const list = await api.projects.list();
  projects.value = list.length > 0 ? list : [await api.projects.create("Inbox")];

  const stillExists = projects.value.some((p) => p.id === currentProjectId.value);
  if (!stillExists) {
    currentProjectId.value = projects.value[0]?.id ?? null;
  }
}

export async function selectProject(id: number): Promise<void> {
  if (id === currentProjectId.value) return;
  currentProjectId.value = id;
  await loadTasks();
}

export async function createProject(name: string): Promise<void> {
  const project = await api.projects.create(name);
  projects.value = [...projects.value, project];
  await selectProject(project.id);
}

export async function deleteProject(id: number): Promise<void> {
  await api.projects.remove(id);
  const remaining = projects.value.filter((p) => p.id !== id);

  if (currentProjectId.value !== id) {
    projects.value = remaining;
    return;
  }

  if (remaining.length > 0) {
    projects.value = remaining;
    await selectProject(remaining[0]!.id);
    return;
  }

  const created = await api.projects.create("Inbox");
  projects.value = [created];
  await selectProject(created.id);
}
