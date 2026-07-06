import type { Tag } from "./tag.js";

export type Priority = "low" | "medium" | "high" | "urgent";

export interface Task {
  id: number;
  projectId: number;
  title: string;
  completed: boolean;
  priority: Priority;
  dueDate: string | null;
  tags: Tag[];
  createdAt: string;
  updatedAt: string;
}

export interface TaskRow {
  id: number;
  project_id: number;
  title: string;
  completed: number;
  priority: string;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export function rowToTask(row: TaskRow, tags: Tag[] = []): Task {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    completed: Boolean(row.completed),
    priority: row.priority as Priority,
    dueDate: row.due_date,
    tags,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
