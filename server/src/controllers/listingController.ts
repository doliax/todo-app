import type { NextFunction, Request, Response } from "express";
import type { ListingFilters } from "../repositories/listingRepository.js";
import { listingService } from "../services/listingService.js";

export const listingController = {
  search(req: Request, res: Response): void {
    res.json(listingService.searchListings(req.query as ListingFilters));
  },

  get(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      res.json(listingService.getListing(id));
    } catch (err) {
      next(err);
    }
  },

  create(req: Request, res: Response, next: NextFunction): void {
    try {
      const listing = listingService.createListing({ ...req.body, userId: req.user!.id });
      res.status(201).json(listing);
    } catch (err) {
      next(err);
    }
  },

  update(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      res.json(listingService.updateListing(id, req.user!.id, req.body));
    } catch (err) {
      next(err);
    }
  },

  remove(req: Request, res: Response, next: NextFunction): void {
    try {
      const id = Number(req.params.id);
      listingService.deleteListing(id, req.user!.id);
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  },
};
