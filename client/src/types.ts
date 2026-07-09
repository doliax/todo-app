export type Operation = "venta" | "alquiler";

export type PriceVerdict = "por_debajo" | "en_mercado" | "por_encima" | "muy_por_encima";

export interface User {
  id: number;
  email: string;
  displayName: string;
  createdAt: string;
  updatedAt: string;
}

export interface Zone {
  id: number;
  slug: string;
  name: string;
  district: string;
  description: string;
  /** Precio de referencia de venta (€/m²), dato orientativo. */
  saleRefPriceM2: number;
  /** Precio de referencia de alquiler (€/m²/mes), dato orientativo. */
  rentRefPriceM2: number;
  listingCount: number;
  reviewCount: number;
  avgRating: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface OperationStats {
  count: number;
  avgPricePerM2: number;
}

export interface ZoneDetail extends Zone {
  market: {
    venta: OperationStats | null;
    alquiler: OperationStats | null;
  };
}

export interface PriceAnalysis {
  pricePerM2: number;
  referencePriceM2: number;
  deviationPct: number;
  verdict: PriceVerdict;
  label: string;
}

export interface Listing {
  id: number;
  userId: number;
  zoneId: number;
  zoneName: string;
  zoneDistrict: string;
  ownerName: string;
  title: string;
  description: string | null;
  operation: Operation;
  /** € totales en venta, €/mes en alquiler. */
  price: number;
  areaM2: number;
  rooms: number;
  bathrooms: number;
  floor: number | null;
  analysis: PriceAnalysis;
  createdAt: string;
  updatedAt: string;
}

export interface Review {
  id: number;
  zoneId: number;
  userId: number;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}
