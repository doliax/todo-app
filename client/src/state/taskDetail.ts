import { signal } from "@preact/signals";
import { api } from "../api";
import type { Subtask } from "../types";

export const openTaskId = signal<number | null>(null);
export const subtasks = signal<Subtask[]>([]);

export async function openTaskDetail(taskId: number): Promise<void> {
  openTaskId.value = taskId;
  subtasks.value = await api.subtasks.list(taskId);
}

export function closeTaskDetail(): void {
  openTaskId.value = null;
  subtasks.value = [];
}

export async function addSubtask(taskId: number, title: string): Promise<void> {
  const created = await api.subtasks.create(taskId, title);
  subtasks.value = [...subtasks.value, created];
}

export async function toggleSubtask(id: number, completed: boolean): Promise<void> {
  const taskId = openTaskId.value;
  if (taskId === null) return;
  const updated = await api.subtasks.update(taskId, id, { completed });
  subtasks.value = subtasks.value.map((s) => (s.id === id ? updated : s));
}

export async function removeSubtask(id: number): Promise<void> {
  const taskId = openTaskId.value;
  if (taskId === null) return;
  await api.subtasks.remove(taskId, id);
  subtasks.value = subtasks.value.filter((s) => s.id !== id);
}
