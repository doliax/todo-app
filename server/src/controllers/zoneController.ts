import type { NextFunction, Request, Response } from "express";
import { reviewService } from "../services/reviewService.js";
import { zoneService } from "../services/zoneService.js";

export const zoneController = {
  list(_req: Request, res: Response): void {
    res.json(zoneService.listZones());
  },

  get(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      res.json(zoneService.getZone(id));
    } catch (err) {
      next(err);
    }
  },

  listReviews(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      res.json(reviewService.listForZone(id));
    } catch (err) {
      next(err);
    }
  },

  createReview(req: Request, res: Response, next: NextFunction): void {
    try {
      const zoneId = Number(req.params.id);
      const { rating, comment } = req.body;
      const review = reviewService.createReview(zoneId, req.user!.id, rating, comment);
      res.status(201).json(review);
    } catch (err) {
      next(err);
    }
  },
};
