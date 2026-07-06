import type { NextFunction, Request, Response } from "express";
import { taskService } from "../services/taskService.js";

export const taskController = {
  list(_req: Request, res: Response): void {
    res.json(taskService.listTasks());
  },

  create(req: Request, res: Response): void {
    const task = taskService.createTask(req.body.title);
    res.status(201).json(task);
  },

  update(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      const task = taskService.updateTask(id, req.body);
      res.json(task);
    } catch (err) {
      next(err);
    }
  },

  remove(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      taskService.deleteTask(id);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  },
};
