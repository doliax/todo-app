import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../src/errors/AppError.js";
import { zoneRepository } from "../../src/repositories/zoneRepository.js";
import { zoneService } from "../../src/services/zoneService.js";

vi.mock("../../src/repositories/zoneRepository.js", () => ({
  zoneRepository: {
    findAll: vi.fn(),
    findById: vi.fn(),
    findSummaryById: vi.fn(),
    marketStatsByZone: vi.fn(),
  },
}));

const summary = {
  id: 1,
  slug: "russafa",
  name: "Russafa",
  district: "L'Eixample",
  description: "El barrio de moda",
  saleRefPriceM2: 3350,
  rentRefPriceM2: 15.2,
  listingCount: 2,
  reviewCount: 1,
  avgRating: 4.5,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("zoneService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lista las zonas del repositorio", () => {
    vi.mocked(zoneRepository.findAll).mockReturnValue([summary]);
    expect(zoneService.listZones()).toEqual([summary]);
  });

  it("devuelve el detalle con las estadísticas de mercado", () => {
    vi.mocked(zoneRepository.findSummaryById).mockReturnValue(summary);
    vi.mocked(zoneRepository.marketStatsByZone).mockReturnValue({
      venta: { count: 2, avgPricePerM2: 3200 },
      alquiler: null,
    });

    const detail = zoneService.getZone(1);
    expect(detail.market.venta).toEqual({ count: 2, avgPricePerM2: 3200 });
    expect(detail.market.alquiler).toBeNull();
  });

  it("lanza NotFoundError para una zona inexistente", () => {
    vi.mocked(zoneRepository.findSummaryById).mockReturnValue(undefined);
    expect(() => zoneService.getZone(999)).toThrow(NotFoundError);
  });

  it("requireZone lanza NotFoundError si la zona no existe", () => {
    vi.mocked(zoneRepository.findById).mockReturnValue(undefined);
    expect(() => zoneService.requireZone(999)).toThrow(NotFoundError);
  });
});
