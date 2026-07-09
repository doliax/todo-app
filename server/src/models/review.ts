export interface Review {
  id: number;
  zoneId: number;
  userId: number;
  /** Nombre visible del autor (join con users); nunca se expone su email. */
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
  updatedAt: string;
}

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
