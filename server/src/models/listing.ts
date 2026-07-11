import type { Operation } from "@pisos-valencia/contracts";

export type { Operation } from "@pisos-valencia/contracts";

export interface Listing {
  id: number;
  userId: number;
  zoneId: number;
  title: string;
  description: string | null;
  operation: Operation;
  /** € totales en venta, €/mes en alquiler. */
  price: number;
  areaM2: number;
  rooms: number;
  bathrooms: number;
  floor: number | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * Anuncio tal y como sale del repositorio: unido a su zona (incluyendo los
 * precios de referencia que el servicio necesita para calcular el análisis)
 * y al nombre visible de su anunciante. Los precios de referencia no forman
 * parte de la respuesta pública del anuncio (el servicio los consume y los
 * descarta); del anunciante solo se expone su displayName, nunca el email.
 */
export interface ListingRecord extends Listing {
  zoneName: string;
  zoneDistrict: string;
  ownerName: string;
  zoneSaleRefPriceM2: number;
  zoneRentRefPriceM2: number;
}

export interface ListingRow {
  id: number;
  user_id: number;
  zone_id: number;
  title: string;
  description: string | null;
  operation: string;
  price: number;
  area_m2: number;
  rooms: number;
  bathrooms: number;
  floor: number | null;
  created_at: string;
  updated_at: string;
  zone_name: string;
  zone_district: string;
  owner_name: string;
  zone_sale_ref_price_m2: number;
  zone_rent_ref_price_m2: number;
}

export function rowToListingRecord(row: ListingRow): ListingRecord {
  return {
    id: row.id,
    userId: row.user_id,
    zoneId: row.zone_id,
    title: row.title,
    description: row.description,
    operation: row.operation as Operation,
    price: row.price,
    areaM2: row.area_m2,
    rooms: row.rooms,
    bathrooms: row.bathrooms,
    floor: row.floor,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    zoneName: row.zone_name,
    zoneDistrict: row.zone_district,
    ownerName: row.owner_name,
    zoneSaleRefPriceM2: row.zone_sale_ref_price_m2,
    zoneRentRefPriceM2: row.zone_rent_ref_price_m2,
  };
}
