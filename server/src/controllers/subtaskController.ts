import type { NextFunction, Request, Response } from "express";
import { subtaskService } from "../services/subtaskService.js";

export const subtaskController = {
  list(req: Request, res: Response, next: NextFunction): void {
    try {
      const taskId = Number(req.params.taskId);
      res.json(subtaskService.listSubtasks(taskId, req.user!.id));
    } catch (err) {
      next(err);
    }
  },

  create(req: Request, res: Response, next: NextFunction): void {
    try {
      const taskId = Number(req.params.taskId);
      const subtask = subtaskService.createSubtask(taskId, req.user!.id, req.body.title);
      res.status(201).json(subtask);
    } catch (err) {
      next(err);
    }
  },

  update(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      const subtask = subtaskService.updateSubtask(id, req.user!.id, req.body);
      res.json(subtask);
    } catch (err) {
      next(err);
    }
  },

  remove(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      subtaskService.deleteSubtask(id, req.user!.id);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  },
};
