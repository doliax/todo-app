import type { NextFunction, Request, Response } from "express";
import type { TaskFilters } from "../repositories/taskRepository.js";
import { taskService } from "../services/taskService.js";

interface ListTasksQuery extends TaskFilters {
  projectId: number;
}

export const taskController = {
  list(req: Request, res: Response, next: NextFunction): void {
    try {
      const { projectId, ...filters } = req.query as unknown as ListTasksQuery;
      res.json(taskService.listTasks(projectId, req.user!.id, filters));
    } catch (err) {
      next(err);
    }
  },

  create(req: Request, res: Response, next: NextFunction): void {
    try {
      const { projectId, title, priority, dueDate, tagNames } = req.body;
      const task = taskService.createTask(projectId, req.user!.id, {
        title,
        priority,
        dueDate,
        tagNames,
      });
      res.status(201).json(task);
    } catch (err) {
      next(err);
    }
  },

  update(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      const task = taskService.updateTask(id, req.user!.id, req.body);
      res.json(task);
    } catch (err) {
      next(err);
    }
  },

  remove(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      taskService.deleteTask(id, req.user!.id);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  },
};
