import { NotFoundError } from "../errors/AppError.js";
import type { Task } from "../models/task.js";
import { taskRepository } from "../repositories/taskRepository.js";

export const taskService = {
  listTasks(): Task[] {
    return taskRepository.findAll();
  },

  createTask(title: string): Task {
    return taskRepository.create({ title });
  },

  updateTask(id: number, updates: { title?: string; completed?: boolean }): Task {
    const updated = taskRepository.update(id, updates);
    if (!updated) throw new NotFoundError("Tarea");
    return updated;
  },

  deleteTask(id: number): void {
    const removed = taskRepository.remove(id);
    if (!removed) throw new NotFoundError("Tarea");
  },
};
