/** Types shared by the REST API and its Preact client. */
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
  saleRefPriceM2: number;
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
  market: Record<Operation, OperationStats | null>;
}

export interface PriceAnalysis {
  pricePerM2: number;
  referencePriceM2: number;
  deviationPct: number;
  verdict: PriceVerdict;
  label: string;
}

export interface ListingResponse {
  id: number;
  userId: number;
  zoneId: number;
  zoneName: string;
  zoneDistrict: string;
  ownerName: string;
  title: string;
  description: string | null;
  operation: Operation;
  price: number;
  areaM2: number;
  rooms: number;
  bathrooms: number;
  floor: number | null;
  analysis: PriceAnalysis;
  createdAt: string;
  updatedAt: string;
}

export interface ListingInput {
  zoneId: number;
  title: string;
  description?: string | null;
  operation: Operation;
  price: number;
  areaM2: number;
  rooms: number;
  bathrooms: number;
  floor?: number | null;
}

export type ListingUpdate = Partial<ListingInput>;
export type ListingSort = "createdAt" | "price" | "pricePerM2" | "areaM2";

export interface ListingSearchFilters {
  zoneId?: number;
  operation?: Operation;
  minPrice?: number;
  maxPrice?: number;
  minRooms?: number;
  q?: string;
  /** Solo los anuncios del usuario autenticado. */
  mine?: boolean;
  sort?: ListingSort;
  order?: "asc" | "desc";
  limit?: number;
  offset?: number;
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

export type ReviewUpdate = Partial<Pick<Review, "rating" | "comment">>;
