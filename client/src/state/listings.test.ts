import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../api";
import type { Listing } from "../types";
import {
  listings,
  loadListings,
  maxPriceFilter,
  minPriceFilter,
  minRoomsFilter,
  operationFilter,
  removeListing,
  searchQuery,
  sortBy,
  sortOrder,
} from "./listings";
import { selectedZoneId } from "./zones";

vi.mock("../api", () => ({
  api: {
    listings: {
      search: vi.fn(),
    },
  },
}));

function fakeListing(id: number): Listing {
  return { id } as Listing;
}

describe("state/listings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listings.value = [];
    selectedZoneId.value = null;
    operationFilter.value = "";
    minPriceFilter.value = "";
    maxPriceFilter.value = "";
    minRoomsFilter.value = "";
    searchQuery.value = "";
    sortBy.value = "createdAt";
    sortOrder.value = "desc";
  });

  it("busca sin filtros cuando no hay zona ni criterios", async () => {
    vi.mocked(api.listings.search).mockResolvedValue([fakeListing(1)]);

    await loadListings();

    expect(api.listings.search).toHaveBeenCalledWith({
      zoneId: undefined,
      operation: undefined,
      minPrice: undefined,
      maxPrice: undefined,
      minRooms: undefined,
      q: undefined,
      sort: "createdAt",
      order: "desc",
    });
    expect(listings.value).toHaveLength(1);
  });

  it("convierte los filtros de texto a números y aplica la zona seleccionada", async () => {
    vi.mocked(api.listings.search).mockResolvedValue([]);
    selectedZoneId.value = 5;
    operationFilter.value = "alquiler";
    minPriceFilter.value = "500";
    maxPriceFilter.value = "1200";
    minRoomsFilter.value = "2";
    searchQuery.value = "balcón";

    await loadListings();

    expect(api.listings.search).toHaveBeenCalledWith(
      expect.objectContaining({
        zoneId: 5,
        operation: "alquiler",
        minPrice: 500,
        maxPrice: 1200,
        minRooms: 2,
        q: "balcón",
      }),
    );
  });

  it("ignora valores numéricos inválidos en los filtros", async () => {
    vi.mocked(api.listings.search).mockResolvedValue([]);
    minPriceFilter.value = "abc";
    maxPriceFilter.value = "-10";

    await loadListings();

    expect(api.listings.search).toHaveBeenCalledWith(
      expect.objectContaining({ minPrice: undefined, maxPrice: undefined }),
    );
  });

  it("removeListing quita el anuncio del estado", () => {
    listings.value = [fakeListing(1), fakeListing(2)];
    removeListing(1);
    expect(listings.value.map((l) => l.id)).toEqual([2]);
  });
});
