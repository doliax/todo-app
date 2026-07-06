import { NotFoundError } from "../errors/AppError.js";
import type { Priority, Task } from "../models/task.js";
import { projectRepository } from "../repositories/projectRepository.js";
import { tagRepository } from "../repositories/tagRepository.js";
import {
  taskRepository,
  type TaskFilters,
  type UpdateTaskInput,
} from "../repositories/taskRepository.js";

function getOwnedProject(projectId: number, userId: number): void {
  const project = projectRepository.findById(projectId);
  if (!project || project.userId !== userId) throw new NotFoundError("Proyecto");
}

function getOwnedTask(id: number, userId: number): Task {
  const task = taskRepository.findById(id);
  if (!task) throw new NotFoundError("Tarea");
  getOwnedProject(task.projectId, userId);
  return task;
}

function resolveTagIds(userId: number, tagNames: string[]): number[] {
  return tagNames.map((name) => {
    const existing = tagRepository.findByName(userId, name);
    if (existing) return existing.id;

    try {
      return tagRepository.create({ userId, name }).id;
    } catch (err) {
      // Lost a race with a concurrent request creating the same tag name for
      // this user (tags.user_id+name is UNIQUE) — it exists now, so look it
      // up instead of failing the whole request over a duplicate that isn't
      // actually a conflict from the caller's point of view.
      const createdConcurrently = tagRepository.findByName(userId, name);
      if (createdConcurrently) return createdConcurrently.id;
      throw err;
    }
  });
}

export interface NewTaskInput {
  title: string;
  priority?: Priority;
  dueDate?: string | null;
  tagNames?: string[];
}

export interface TaskUpdates {
  title?: string;
  completed?: boolean;
  priority?: Priority;
  dueDate?: string | null;
  tagNames?: string[];
}

export const taskService = {
  listTasks(projectId: number, userId: number, filters: TaskFilters = {}): Task[] {
    getOwnedProject(projectId, userId);
    return taskRepository.findAllByProject(projectId, filters);
  },

  createTask(projectId: number, userId: number, input: NewTaskInput): Task {
    getOwnedProject(projectId, userId);
    const task = taskRepository.create({
      projectId,
      title: input.title,
      priority: input.priority,
      dueDate: input.dueDate,
    });

    if (input.tagNames?.length) {
      taskRepository.setTags(task.id, resolveTagIds(userId, input.tagNames));
      return taskRepository.findById(task.id)!;
    }

    return task;
  },

  updateTask(id: number, userId: number, updates: TaskUpdates): Task {
    getOwnedTask(id, userId);

    const { tagNames, ...rest } = updates;
    taskRepository.update(id, rest as UpdateTaskInput);

    if (tagNames !== undefined) {
      taskRepository.setTags(id, resolveTagIds(userId, tagNames));
    }

    return taskRepository.findById(id)!;
  },

  deleteTask(id: number, userId: number): void {
    getOwnedTask(id, userId);
    taskRepository.remove(id);
  },
};
