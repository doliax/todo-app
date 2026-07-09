import { computed, signal } from "@preact/signals";
import { api, type ListingSort } from "../api";
import type { Listing, Operation } from "../types";
import { selectedZoneId } from "./zones";

export const listings = signal<Listing[]>([]);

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
export const sortBy = signal<ListingSort>("createdAt");
export const sortOrder = signal<"asc" | "desc">("desc");

function asNumber(value: string): number | undefined {
  const parsed = Number(value);
  return value !== "" && Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined;
}

export async function loadListings(): Promise<void> {
  listings.value = await api.listings.search({
    zoneId: selectedZoneId.value ?? undefined,
    operation: operationFilter.value || undefined,
    minPrice: asNumber(minPriceFilter.value),
    maxPrice: asNumber(maxPriceFilter.value),
    minRooms: asNumber(minRoomsFilter.value),
    q: searchQuery.value || undefined,
    sort: sortBy.value,
    order: sortOrder.value,
  });
}

export function removeListing(id: number): void {
  listings.value = listings.value.filter((l) => l.id !== id);
}
