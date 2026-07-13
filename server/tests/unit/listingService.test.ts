import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../src/errors/AppError.js";
import type { ListingRecord } from "../../src/models/listing.js";
import { listingRepository } from "../../src/repositories/listingRepository.js";
import { zoneRepository } from "../../src/repositories/zoneRepository.js";
import { listingService } from "../../src/services/listingService.js";

vi.mock("../../src/repositories/listingRepository.js", () => ({
  listingRepository: {
    search: vi.fn(),
    count: vi.fn(),
    findById: vi.fn(),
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
  id: 2,
  slug: "russafa",
  name: "Russafa",
  district: "L'Eixample",
  description: "El barrio de moda",
  saleRefPriceM2: 3000,
  rentRefPriceM2: 15,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const record: ListingRecord = {
  id: 1,
  userId: 7,
  zoneId: 2,
  title: "Piso luminoso en Russafa",
  description: null,
  operation: "venta",
  price: 300_000,
  areaM2: 100,
  rooms: 3,
  bathrooms: 1,
  floor: 2,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  zoneName: "Russafa",
  zoneDistrict: "L'Eixample",
  ownerName: "Ana",
  zoneSaleRefPriceM2: 3000,
  zoneRentRefPriceM2: 15,
};

describe("listingService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("adjunta el análisis de precio a cada resultado de búsqueda", () => {
    vi.mocked(listingRepository.search).mockReturnValue([record]);

    const [listing] = listingService.searchListings({ zoneId: 2 }, 7);

    expect(listing!.analysis).toMatchObject({
      pricePerM2: 3000,
      referencePriceM2: 3000,
      deviationPct: 0,
      verdict: "en_mercado",
    });
    expect(listingRepository.search).toHaveBeenCalledWith({ zoneId: 2 });
  });

  it("traduce el filtro 'mine' al ownerId del usuario autenticado", () => {
    vi.mocked(listingRepository.search).mockReturnValue([]);
    vi.mocked(listingRepository.count).mockReturnValue(0);

    listingService.searchListings({ mine: true, operation: "venta" }, 7);
    expect(listingRepository.search).toHaveBeenCalledWith({ operation: "venta", ownerId: 7 });

    listingService.countListings({ mine: true }, 7);
    expect(listingRepository.count).toHaveBeenCalledWith({ ownerId: 7 });
  });

  it("no expone los precios de referencia internos de la zona en la respuesta", () => {
    vi.mocked(listingRepository.search).mockReturnValue([record]);

    const [listing] = listingService.searchListings({}, 7);

    expect(listing).not.toHaveProperty("zoneSaleRefPriceM2");
    expect(listing).not.toHaveProperty("zoneRentRefPriceM2");
    expect(listing).toMatchObject({
      zoneName: "Russafa",
      zoneDistrict: "L'Eixample",
      ownerName: "Ana",
    });
  });

  it("usa la referencia de alquiler para anuncios de alquiler", () => {
    vi.mocked(listingRepository.findById).mockReturnValue({
      ...record,
      operation: "alquiler",
      price: 1800,
    });

    const listing = listingService.getListing(1);
    expect(listing.analysis.referencePriceM2).toBe(15);
    expect(listing.analysis.pricePerM2).toBe(18);
    expect(listing.analysis.verdict).toBe("por_encima");
  });

  it("lanza NotFoundError al leer un anuncio inexistente", () => {
    vi.mocked(listingRepository.findById).mockReturnValue(undefined);
    expect(() => listingService.getListing(999)).toThrow(NotFoundError);
  });

  it("rechaza crear un anuncio en una zona inexistente", () => {
    vi.mocked(zoneRepository.findById).mockReturnValue(undefined);

    expect(() =>
      listingService.createListing({
        userId: 7,
        zoneId: 999,
        title: "Piso fantasma",
        operation: "venta",
        price: 100_000,
        areaM2: 50,
        rooms: 2,
        bathrooms: 1,
      }),
    ).toThrow(NotFoundError);
    expect(listingRepository.create).not.toHaveBeenCalled();
  });

  it("crea el anuncio cuando la zona existe", () => {
    vi.mocked(zoneRepository.findById).mockReturnValue(zone);
    vi.mocked(listingRepository.create).mockReturnValue(record);

    const listing = listingService.createListing({
      userId: 7,
      zoneId: 2,
      title: "Piso luminoso en Russafa",
      operation: "venta",
      price: 300_000,
      areaM2: 100,
      rooms: 3,
      bathrooms: 1,
    });

    expect(listing.analysis.verdict).toBe("en_mercado");
  });

  it("devuelve 404 uniforme al modificar el anuncio de otro usuario", () => {
    vi.mocked(listingRepository.findById).mockReturnValue(record);

    expect(() => listingService.updateListing(1, 99, { price: 200_000 })).toThrow(NotFoundError);
    expect(listingRepository.update).not.toHaveBeenCalled();
  });

  it("devuelve 404 uniforme al eliminar el anuncio de otro usuario", () => {
    vi.mocked(listingRepository.findById).mockReturnValue(record);

    expect(() => listingService.deleteListing(1, 99)).toThrow(NotFoundError);
    expect(listingRepository.remove).not.toHaveBeenCalled();
  });

  it("valida la zona nueva al mover un anuncio de zona", () => {
    vi.mocked(listingRepository.findById).mockReturnValue(record);
    vi.mocked(zoneRepository.findById).mockReturnValue(undefined);

    expect(() => listingService.updateListing(1, 7, { zoneId: 999 })).toThrow(NotFoundError);
    expect(listingRepository.update).not.toHaveBeenCalled();
  });

  it("actualiza un anuncio propio y recalcula el análisis", () => {
    vi.mocked(listingRepository.findById).mockReturnValue(record);
    vi.mocked(listingRepository.update).mockReturnValue({ ...record, price: 600_000 });

    const listing = listingService.updateListing(1, 7, { price: 600_000 });
    expect(listing.analysis.verdict).toBe("muy_por_encima");
    expect(listing.analysis.deviationPct).toBe(100);
  });

  it("elimina un anuncio propio", () => {
    vi.mocked(listingRepository.findById).mockReturnValue(record);

    listingService.deleteListing(1, 7);
    expect(listingRepository.remove).toHaveBeenCalledWith(1);
  });
});
