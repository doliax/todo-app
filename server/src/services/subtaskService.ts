import { NotFoundError } from "../errors/AppError.js";
import type { Subtask } from "../models/subtask.js";
import { projectRepository } from "../repositories/projectRepository.js";
import { subtaskRepository } from "../repositories/subtaskRepository.js";
import { taskRepository } from "../repositories/taskRepository.js";

function getOwnedTask(taskId: number, userId: number): void {
  const task = taskRepository.findById(taskId);
  if (!task) throw new NotFoundError("Tarea");
  const project = projectRepository.findById(task.projectId);
  if (!project || project.userId !== userId) throw new NotFoundError("Tarea");
}

function getOwnedSubtask(id: number, userId: number): Subtask {
  const subtask = subtaskRepository.findById(id);
  if (!subtask) throw new NotFoundError("Subtarea");
  getOwnedTask(subtask.taskId, userId);
  return subtask;
}

export const subtaskService = {
  listSubtasks(taskId: number, userId: number): Subtask[] {
    getOwnedTask(taskId, userId);
    return subtaskRepository.findAllByTask(taskId);
  },

  createSubtask(taskId: number, userId: number, title: string): Subtask {
    getOwnedTask(taskId, userId);
    return subtaskRepository.create({ taskId, title });
  },

  updateSubtask(
    id: number,
    userId: number,
    updates: { title?: string; completed?: boolean },
  ): Subtask {
    getOwnedSubtask(id, userId);
    return subtaskRepository.update(id, updates)!;
  },

  deleteSubtask(id: number, userId: number): void {
    getOwnedSubtask(id, userId);
    subtaskRepository.remove(id);
  },
};
