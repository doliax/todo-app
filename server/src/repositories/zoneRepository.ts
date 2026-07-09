import { getDb } from "../db/index.js";
import {
  rowToZone,
  rowToZoneSummary,
  type OperationStats,
  type Zone,
  type ZoneRow,
  type ZoneSummary,
  type ZoneSummaryRow,
} from "../models/zone.js";

const SUMMARY_SQL = `
  SELECT
    zones.*,
    (SELECT COUNT(*) FROM listings WHERE listings.zone_id = zones.id) AS listing_count,
    (SELECT COUNT(*) FROM zone_reviews WHERE zone_reviews.zone_id = zones.id) AS review_count,
    (SELECT AVG(rating) FROM zone_reviews WHERE zone_reviews.zone_id = zones.id) AS avg_rating
  FROM zones
`;

export const zoneRepository = {
  findAll(): ZoneSummary[] {
    const rows = getDb()
      .prepare(`${SUMMARY_SQL} ORDER BY zones.name ASC`)
      .all() as unknown as ZoneSummaryRow[];
    return rows.map(rowToZoneSummary);
  },

  findById(id: number): Zone | undefined {
    const row = getDb().prepare("SELECT * FROM zones WHERE id = ?").get(id) as
      | ZoneRow
      | undefined;
    return row ? rowToZone(row) : undefined;
  },

  findSummaryById(id: number): ZoneSummary | undefined {
    const row = getDb().prepare(`${SUMMARY_SQL} WHERE zones.id = ?`).get(id) as
      | ZoneSummaryRow
      | undefined;
    return row ? rowToZoneSummary(row) : undefined;
  },

  /** Precio medio real (€/m²) de los anuncios publicados, por operación. */
  marketStatsByZone(zoneId: number): { venta: OperationStats | null; alquiler: OperationStats | null } {
    const rows = getDb()
      .prepare(
        `SELECT operation, COUNT(*) AS count, AVG(price / area_m2) AS avg_price_per_m2
         FROM listings WHERE zone_id = ? GROUP BY operation`,
      )
      .all(zoneId) as unknown as Array<{
      operation: string;
      count: number;
      avg_price_per_m2: number;
    }>;

    const stats: { venta: OperationStats | null; alquiler: OperationStats | null } = {
      venta: null,
      alquiler: null,
    };
    for (const row of rows) {
      stats[row.operation as "venta" | "alquiler"] = {
        count: row.count,
        avgPricePerM2: Math.round(row.avg_price_per_m2 * 100) / 100,
      };
    }
    return stats;
  },
};
