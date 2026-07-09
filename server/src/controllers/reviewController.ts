import type { NextFunction, Request, Response } from "express";
import { reviewService } from "../services/reviewService.js";

export const reviewController = {
  update(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      res.json(reviewService.updateReview(id, req.user!.id, req.body));
    } catch (err) {
      next(err);
    }
  },

  remove(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      reviewService.deleteReview(id, req.user!.id);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  },
};
