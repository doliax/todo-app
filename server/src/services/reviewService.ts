import { ConflictError, NotFoundError } from "../errors/AppError.js";
import type { Review } from "../models/review.js";
import {
  reviewRepository,
  type UpdateReviewInput,
} from "../repositories/reviewRepository.js";
import { zoneService } from "./zoneService.js";

// Igual que con los anuncios: las opiniones se leen públicamente (entre
// usuarios autenticados) pero solo su autor puede modificarlas, con 404
// uniforme para no revelar la existencia ni la propiedad del recurso.
function getOwnedReview(id: number, userId: number): Review {
  const review = reviewRepository.findById(id);
  if (!review || review.userId !== userId) throw new NotFoundError("Opinión");
  return review;
}

export const reviewService = {
  listForZone(zoneId: number): Review[] {
    zoneService.requireZone(zoneId);
    return reviewRepository.findAllByZone(zoneId);
  },

  createReview(zoneId: number, userId: number, rating: number, comment: string): Review {
    zoneService.requireZone(zoneId);
    if (reviewRepository.findByZoneAndUser(zoneId, userId)) {
      throw new ConflictError("Ya has publicado una opinión sobre esta zona");
    }
    return reviewRepository.create({ zoneId, userId, rating, comment });
  },

  updateReview(id: number, userId: number, updates: UpdateReviewInput): Review {
    getOwnedReview(id, userId);
    return reviewRepository.update(id, updates)!;
  },

  deleteReview(id: number, userId: number): void {
    getOwnedReview(id, userId);
    reviewRepository.remove(id);
  },
};
