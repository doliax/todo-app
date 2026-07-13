import { computed, signal } from "@preact/signals";
import { api, type ListingSort } from "../api";
import type { Listing, Operation } from "../types";
import { selectedZoneId } from "./zones";

export const listings = signal<Listing[]>([]);
export const listingsTotal = signal(0);
export const listingPage = signal(1);
export const LISTINGS_PER_PAGE = 20;

/** Anuncio abierto en el panel de detalle (null = panel cerrado). */
export const openListingId = signal<number | null>(null);

// Se resuelve contra la lista cargada: si el anuncio desaparece (borrado o
// filtrado), el panel se cierra solo.
export const openListing = computed(
  () => listings.value.find((l) => l.id === openListingId.value) ?? null,
);

export function openListingDetail(id: number): void {
  openListingId.value = id;
}

export function closeListingDetail(): void {
  openListingId.value = null;
}

// Filtros de búsqueda. Los numéricos se guardan como texto tal y como los
// escribe el usuario y se convierten al lanzar la petición.
export const operationFilter = signal<Operation | "">("");
export const minPriceFilter = signal("");
export const maxPriceFilter = signal("");
export const minRoomsFilter = signal("");
export const searchQuery = signal("");
export const onlyMineFilter = signal(false);
export const sortBy = signal<ListingSort>("createdAt");
export const sortOrder = signal<"asc" | "desc">("desc");

function asPositiveNumber(value: string): number | undefined {
  const parsed = Number(value);
  return value !== "" && Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

function asNonNegativeInteger(value: string): number | undefined {
  const parsed = Number(value);
  return value !== "" && Number.isInteger(parsed) && parsed >= 0 ? parsed : undefined;
}

let activeRequest: AbortController | undefined;

export async function loadListings(options: { page?: number; reset?: boolean } = {}): Promise<void> {
  const page = options.reset ? 1 : (options.page ?? listingPage.value);
  activeRequest?.abort();
  const controller = new AbortController();
  activeRequest = controller;

  try {
    const result = await api.listings.search(
      {
        zoneId: selectedZoneId.value ?? undefined,
        operation: operationFilter.value || undefined,
        minPrice: asPositiveNumber(minPriceFilter.value),
        maxPrice: asPositiveNumber(maxPriceFilter.value),
        minRooms: asNonNegativeInteger(minRoomsFilter.value),
        q: searchQuery.value || undefined,
        mine: onlyMineFilter.value || undefined,
        sort: sortBy.value,
        order: sortOrder.value,
        limit: LISTINGS_PER_PAGE,
        offset: (page - 1) * LISTINGS_PER_PAGE,
      },
      controller.signal,
    );
    if (activeRequest !== controller) return;
    listingPage.value = page;
    listings.value = result.items;
    listingsTotal.value = result.total;
  } catch (err) {
    if (controller.signal.aborted) return;
    throw err;
  } finally {
    if (activeRequest === controller) activeRequest = undefined;
  }
}

export async function removeListing(id: number): Promise<void> {
  listings.value = listings.value.filter((l) => l.id !== id);
  listingsTotal.value = Math.max(0, listingsTotal.value - 1);

  // Si otras páginas siguen teniendo resultados, recarga para rellenar el
  // hueco de la página actual (y retrocede si la última se quedó vacía).
  if (listingsTotal.value > listings.value.length) {
    const lastPage = Math.max(1, Math.ceil(listingsTotal.value / LISTINGS_PER_PAGE));
    await loadListings({ page: Math.min(listingPage.value, lastPage) });
  }
}
