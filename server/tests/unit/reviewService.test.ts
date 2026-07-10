import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError, NotFoundError } from "../../src/errors/AppError.js";
import type { Review } from "../../src/models/review.js";
import { reviewRepository } from "../../src/repositories/reviewRepository.js";
import { zoneRepository } from "../../src/repositories/zoneRepository.js";
import { reviewService } from "../../src/services/reviewService.js";

vi.mock("../../src/repositories/reviewRepository.js", () => ({
  reviewRepository: {
    findAllByZone: vi.fn(),
    findById: vi.fn(),
    findByZoneAndUser: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock("../../src/repositories/zoneRepository.js", () => ({
  zoneRepository: {
    findAll: vi.fn(),
    findById: vi.fn(),
    findSummaryById: vi.fn(),
    marketStatsByZone: vi.fn(),
  },
}));

const zone = {
  id: 3,
  slug: "benimaclet",
  name: "Benimaclet",
  district: "Benimaclet",
  description: "Espíritu de pueblo",
  saleRefPriceM2: 2350,
  rentRefPriceM2: 12.6,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const review: Review = {
  id: 1,
  zoneId: 3,
  userId: 7,
  authorName: "Ana",
  rating: 4,
  comment: "Barrio tranquilo y bien comunicado",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("reviewService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lista las opiniones de una zona existente", () => {
    vi.mocked(zoneRepository.findById).mockReturnValue(zone);
    vi.mocked(reviewRepository.findAllByZone).mockReturnValue([review]);

    expect(reviewService.listForZone(3)).toEqual([review]);
  });

  it("lanza NotFoundError al listar opiniones de una zona inexistente", () => {
    vi.mocked(zoneRepository.findById).mockReturnValue(undefined);
    expect(() => reviewService.listForZone(999)).toThrow(NotFoundError);
  });

  it("crea una opinión nueva", () => {
    vi.mocked(zoneRepository.findById).mockReturnValue(zone);
    vi.mocked(reviewRepository.findByZoneAndUser).mockReturnValue(undefined);
    vi.mocked(reviewRepository.create).mockReturnValue(review);

    const created = reviewService.createReview(3, 7, 4, "Barrio tranquilo y bien comunicado");
    expect(created).toEqual(review);
    expect(reviewRepository.create).toHaveBeenCalledWith({
      zoneId: 3,
      userId: 7,
      rating: 4,
      comment: "Barrio tranquilo y bien comunicado",
    });
  });

  it("lanza ConflictError si el usuario ya opinó sobre la zona", () => {
    vi.mocked(zoneRepository.findById).mockReturnValue(zone);
    vi.mocked(reviewRepository.findByZoneAndUser).mockReturnValue(review);

    expect(() => reviewService.createReview(3, 7, 5, "Otra vez")).toThrow(ConflictError);
    expect(reviewRepository.create).not.toHaveBeenCalled();
  });

  it("devuelve 404 uniforme al editar la opinión de otro usuario", () => {
    vi.mocked(reviewRepository.findById).mockReturnValue(review);

    expect(() => reviewService.updateReview(1, 99, { rating: 1 })).toThrow(NotFoundError);
    expect(reviewRepository.update).not.toHaveBeenCalled();
  });

  it("edita una opinión propia", () => {
    vi.mocked(reviewRepository.findById).mockReturnValue(review);
    vi.mocked(reviewRepository.update).mockReturnValue({ ...review, rating: 2 });

    const updated = reviewService.updateReview(1, 7, { rating: 2 });
    expect(updated.rating).toBe(2);
  });

  it("devuelve 404 uniforme al eliminar la opinión de otro usuario", () => {
    vi.mocked(reviewRepository.findById).mockReturnValue(review);

    expect(() => reviewService.deleteReview(1, 99)).toThrow(NotFoundError);
    expect(reviewRepository.remove).not.toHaveBeenCalled();
  });

  it("elimina una opinión propia", () => {
    vi.mocked(reviewRepository.findById).mockReturnValue(review);

    reviewService.deleteReview(1, 7);
    expect(reviewRepository.remove).toHaveBeenCalledWith(1);
  });
});
