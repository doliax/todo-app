import { NotFoundError } from "../errors/AppError.js";
import type { ListingResponse, ListingSearchFilters } from "@pisos-valencia/contracts";
import type { ListingRecord } from "../models/listing.js";
import {
  listingRepository,
  type CreateListingInput,
  type ListingFilters,
  type UpdateListingInput,
} from "../repositories/listingRepository.js";
import { analyzePrice, referencePriceFor } from "./priceAnalysis.js";
import { zoneService } from "./zoneService.js";

/** Forma pública de un anuncio: datos + zona + anunciante + veredicto de precio. */
export type { ListingResponse } from "@pisos-valencia/contracts";

function toResponse(record: ListingRecord): ListingResponse {
  const { zoneSaleRefPriceM2, zoneRentRefPriceM2, ...listing } = record;
  const reference = referencePriceFor(listing.operation, {
    saleRefPriceM2: zoneSaleRefPriceM2,
    rentRefPriceM2: zoneRentRefPriceM2,
  });
  return { ...listing, analysis: analyzePrice(listing, reference) };
}

// Los anuncios son visibles para cualquier usuario autenticado (es un
// buscador), pero solo su autor puede modificarlos o eliminarlos. Para las
// mutaciones se devuelve un 404 uniforme —nunca 403— igual que en el resto
// de la app, para no confirmar a terceros a quién pertenece cada recurso.
function getOwnedListing(id: number, userId: number): ListingRecord {
  const listing = listingRepository.findById(id);
  if (!listing || listing.userId !== userId) throw new NotFoundError("Anuncio");
  return listing;
}

// El flag `mine` de la API se traduce aquí al ownerId de la sesión: el
// repositorio solo entiende de columnas, no de usuarios autenticados.
function toRepoFilters(filters: ListingSearchFilters, userId: number): ListingFilters {
  const { mine, ...rest } = filters;
  return mine ? { ...rest, ownerId: userId } : rest;
}

export const listingService = {
  searchListings(filters: ListingSearchFilters, userId: number): ListingResponse[] {
    return listingRepository.search(toRepoFilters(filters, userId)).map(toResponse);
  },

  countListings(filters: ListingSearchFilters, userId: number): number {
    return listingRepository.count(toRepoFilters(filters, userId));
  },

  getListing(id: number): ListingResponse {
    const listing = listingRepository.findById(id);
    if (!listing) throw new NotFoundError("Anuncio");
    return toResponse(listing);
  },

  createListing(input: CreateListingInput): ListingResponse {
    zoneService.requireZone(input.zoneId);
    return toResponse(listingRepository.create(input));
  },

  updateListing(id: number, userId: number, updates: UpdateListingInput): ListingResponse {
    getOwnedListing(id, userId);
    if (updates.zoneId !== undefined) zoneService.requireZone(updates.zoneId);
    return toResponse(listingRepository.update(id, updates)!);
  },

  deleteListing(id: number, userId: number): void {
    getOwnedListing(id, userId);
    listingRepository.remove(id);
  },
};
