import type { Zone as ZoneSummaryContract } from "@pisos-valencia/contracts";

// Las formas públicas (resumen con agregados y detalle con mercado) son
// contratos compartidos con el cliente; aquí viven solo el dominio interno
// (la zona sin agregados) y el mapeo fila ↔ dominio.
export type { OperationStats, ZoneDetail } from "@pisos-valencia/contracts";
export type { Zone as ZoneSummary } from "@pisos-valencia/contracts";

export interface Zone {
  id: number;
  slug: string;
  name: string;
  district: string;
  description: string;
  saleRefPriceM2: number;
  rentRefPriceM2: number;
  createdAt: string;
  updatedAt: string;
}

export interface ZoneRow {
  id: number;
  slug: string;
  name: string;
  district: string;
  description: string;
  sale_ref_price_m2: number;
  rent_ref_price_m2: number;
  created_at: string;
  updated_at: string;
}

export interface ZoneSummaryRow extends ZoneRow {
  listing_count: number;
  review_count: number;
  avg_rating: number | null;
}

export function rowToZone(row: ZoneRow): Zone {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    district: row.district,
    description: row.description,
    saleRefPriceM2: row.sale_ref_price_m2,
    rentRefPriceM2: row.rent_ref_price_m2,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function rowToZoneSummary(row: ZoneSummaryRow): ZoneSummaryContract {
  return {
    ...rowToZone(row),
    listingCount: row.listing_count,
    reviewCount: row.review_count,
    avgRating: row.avg_rating === null ? null : Math.round(row.avg_rating * 10) / 10,
  };
}
