import { getDb } from "../db/index.js";
import { rowToReview, type Review, type ReviewRow } from "../models/review.js";

export interface CreateReviewInput {
  zoneId: number;
  userId: number;
  rating: number;
  comment: string;
}

export interface UpdateReviewInput {
  rating?: number;
  comment?: string;
}

const SELECT_SQL = `
  SELECT zone_reviews.*, users.display_name AS author_name
  FROM zone_reviews
  JOIN users ON users.id = zone_reviews.user_id
`;

export const reviewRepository = {
  findAllByZone(zoneId: number): Review[] {
    const rows = getDb()
      .prepare(`${SELECT_SQL} WHERE zone_reviews.zone_id = ? ORDER BY zone_reviews.created_at DESC, zone_reviews.id DESC`)
      .all(zoneId) as unknown as ReviewRow[];
    return rows.map(rowToReview);
  },

  findById(id: number): Review | undefined {
    const row = getDb().prepare(`${SELECT_SQL} WHERE zone_reviews.id = ?`).get(id) as
      | ReviewRow
      | undefined;
    return row ? rowToReview(row) : undefined;
  },

  findByZoneAndUser(zoneId: number, userId: number): Review | undefined {
    const row = getDb()
      .prepare(`${SELECT_SQL} WHERE zone_reviews.zone_id = ? AND zone_reviews.user_id = ?`)
      .get(zoneId, userId) as ReviewRow | undefined;
    return row ? rowToReview(row) : undefined;
  },

  create(input: CreateReviewInput): Review {
    const now = new Date().toISOString();
    const result = getDb()
      .prepare(
        `INSERT INTO zone_reviews (zone_id, user_id, rating, comment, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .run(input.zoneId, input.userId, input.rating, input.comment, now, now);
    return this.findById(Number(result.lastInsertRowid))!;
  },

  update(id: number, input: UpdateReviewInput): Review | undefined {
    const existing = this.findById(id);
    if (!existing) return undefined;

    const rating = input.rating ?? existing.rating;
    const comment = input.comment ?? existing.comment;
    const now = new Date().toISOString();

    getDb()
      .prepare("UPDATE zone_reviews SET rating = ?, comment = ?, updated_at = ? WHERE id = ?")
      .run(rating, comment, now, id);

    return this.findById(id);
  },

  remove(id: number): boolean {
    const result = getDb().prepare("DELETE FROM zone_reviews WHERE id = ?").run(id);
    return result.changes > 0;
  },
};
