import type { NextFunction, Request, Response } from "express";
import { projectService } from "../services/projectService.js";

export const projectController = {
  list(req: Request, res: Response): void {
    res.json(projectService.listProjects(req.user!.id));
  },

  create(req: Request, res: Response): void {
    const { name, color } = req.body;
    const project = projectService.createProject(req.user!.id, name, color);
    res.status(201).json(project);
  },

  get(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      res.json(projectService.getProject(id, req.user!.id));
    } catch (err) {
      next(err);
    }
  },

  update(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      res.json(projectService.updateProject(id, req.user!.id, req.body));
    } catch (err) {
      next(err);
    }
  },

  remove(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      projectService.deleteProject(id, req.user!.id);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  },
};
