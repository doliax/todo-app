export type Priority = "low" | "medium" | "high" | "urgent";

export interface Tag {
  id: number;
  userId: number;
  name: string;
  color: string | null;
}

export interface Subtask {
  id: number;
  taskId: number;
  title: string;
  completed: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  id: number;
  title: string;
  completed: boolean;
  priority: Priority;
  dueDate: string | null;
  tags: Tag[];
  createdAt: string;
  updatedAt: string;
}

export type Filter = "all" | "active" | "completed";

export interface User {
  id: number;
  email: string;
  displayName: string;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: number;
  userId: number;
  name: string;
  color: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}
