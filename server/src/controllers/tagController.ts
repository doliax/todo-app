import type { NextFunction, Request, Response } from "express";
import { tagService } from "../services/tagService.js";

export const tagController = {
  list(req: Request, res: Response): void {
    res.json(tagService.listTags(req.user!.id));
  },

  create(req: Request, res: Response, next: NextFunction): void {
    try {
      const { name, color } = req.body;
      const tag = tagService.createTag(req.user!.id, name, color);
      res.status(201).json(tag);
    } catch (err) {
      next(err);
    }
  },

  remove(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      tagService.deleteTag(id, req.user!.id);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  },
};
