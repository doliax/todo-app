import type { Review } from "@pisos-valencia/contracts";

// La forma pública de la opinión (con authorName — el displayName del autor,
// nunca su email) es un contrato compartido; aquí solo queda el mapeo de fila.
export type { Review } from "@pisos-valencia/contracts";

export interface ReviewRow {
  id: number;
  zone_id: number;
  user_id: number;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
  updated_at: string;
}

export function rowToReview(row: ReviewRow): Review {
  return {
    id: row.id,
    zoneId: row.zone_id,
    userId: row.user_id,
    authorName: row.author_name,
    rating: row.rating,
    comment: row.comment,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
