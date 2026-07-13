import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../api";
import type { Listing } from "../types";
import {
  LISTINGS_PER_PAGE,
  listingPage,
  listings,
  listingsTotal,
  loadListings,
  maxPriceFilter,
  minPriceFilter,
  minRoomsFilter,
  onlyMineFilter,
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
    listingsTotal.value = 0;
    listingPage.value = 1;
    selectedZoneId.value = null;
    operationFilter.value = "";
    minPriceFilter.value = "";
    maxPriceFilter.value = "";
    minRoomsFilter.value = "";
    searchQuery.value = "";
    onlyMineFilter.value = false;
    sortBy.value = "createdAt";
    sortOrder.value = "desc";
  });

  it("busca sin filtros cuando no hay zona ni criterios", async () => {
    vi.mocked(api.listings.search).mockResolvedValue({ items: [fakeListing(1)], total: 1 });

    await loadListings();

    expect(api.listings.search).toHaveBeenCalledWith(
      {
        zoneId: undefined,
        operation: undefined,
        minPrice: undefined,
        maxPrice: undefined,
        minRooms: undefined,
        q: undefined,
        sort: "createdAt",
        order: "desc",
        limit: 20,
        offset: 0,
      },
      expect.any(AbortSignal),
    );
    expect(listings.value).toHaveLength(1);
  });

  it("convierte los filtros de texto a números y aplica la zona seleccionada", async () => {
    vi.mocked(api.listings.search).mockResolvedValue({ items: [], total: 0 });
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
      expect.any(AbortSignal),
    );
  });

  it("envía mine=true solo cuando el filtro 'Mis anuncios' está activo", async () => {
    vi.mocked(api.listings.search).mockResolvedValue({ items: [], total: 0 });

    await loadListings();
    expect(api.listings.search).toHaveBeenLastCalledWith(
      expect.objectContaining({ mine: undefined }),
      expect.any(AbortSignal),
    );

    onlyMineFilter.value = true;
    await loadListings();
    expect(api.listings.search).toHaveBeenLastCalledWith(
      expect.objectContaining({ mine: true }),
      expect.any(AbortSignal),
    );
  });

  it("ignora valores numéricos inválidos en los filtros", async () => {
    vi.mocked(api.listings.search).mockResolvedValue({ items: [], total: 0 });
    minPriceFilter.value = "abc";
    maxPriceFilter.value = "-10";

    await loadListings();

    expect(api.listings.search).toHaveBeenCalledWith(
      expect.objectContaining({ minPrice: undefined, maxPrice: undefined }),
      expect.any(AbortSignal),
    );
  });

  it("removeListing quita el anuncio y descuenta el total", async () => {
    listings.value = [fakeListing(1), fakeListing(2)];
    listingsTotal.value = 2;

    await removeListing(1);

    expect(listings.value.map((l) => l.id)).toEqual([2]);
    expect(listingsTotal.value).toBe(1);
    expect(api.listings.search).not.toHaveBeenCalled();
  });

  it("removeListing recarga la página cuando quedan resultados en otras páginas", async () => {
    // Última página con un solo anuncio; al borrarlo debe retroceder a la anterior.
    listings.value = [fakeListing(21)];
    listingsTotal.value = LISTINGS_PER_PAGE + 1;
    listingPage.value = 2;
    vi.mocked(api.listings.search).mockResolvedValue({
      items: [fakeListing(1)],
      total: LISTINGS_PER_PAGE,
    });

    await removeListing(21);

    expect(api.listings.search).toHaveBeenCalledWith(
      expect.objectContaining({ offset: 0 }),
      expect.any(AbortSignal),
    );
    expect(listingPage.value).toBe(1);
  });
});
