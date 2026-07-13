import { getDb } from "../db/index.js";
import type { ListingSearchFilters } from "@pisos-valencia/contracts";
import {
  rowToListingRecord,
  type ListingRecord,
  type ListingRow,
} from "../models/listing.js";
import type { Operation } from "@pisos-valencia/contracts";

export interface CreateListingInput {
  userId: number;
  zoneId: number;
  title: string;
  description?: string | null | undefined;
  operation: Operation;
  price: number;
  areaM2: number;
  rooms: number;
  bathrooms: number;
  floor?: number | null | undefined;
}

export interface UpdateListingInput {
  zoneId?: number;
  title?: string;
  description?: string | null;
  operation?: Operation;
  price?: number;
  areaM2?: number;
  rooms?: number;
  bathrooms?: number;
  floor?: number | null;
}

/**
 * Filtros a nivel de SQL: el flag `mine` de la API ya llega aquí resuelto por
 * el servicio a un `ownerId` concreto (la capa de datos no conoce la sesión).
 */
export type ListingFilters = Omit<ListingSearchFilters, "mine"> & { ownerId?: number };

// Los nombres de columna nunca salen de esta tabla: el input del usuario solo
// viaja como parámetro preparado, jamás interpolado en el SQL.
const SORT_COLUMNS: Record<NonNullable<ListingFilters["sort"]>, string> = {
  createdAt: "listings.created_at",
  price: "listings.price",
  pricePerM2: "(listings.price / listings.area_m2)",
  areaM2: "listings.area_m2",
};

const SELECT_SQL = `
  SELECT
    listings.*,
    zones.name AS zone_name,
    zones.district AS zone_district,
    users.display_name AS owner_name,
    zones.sale_ref_price_m2 AS zone_sale_ref_price_m2,
    zones.rent_ref_price_m2 AS zone_rent_ref_price_m2
  FROM listings
  JOIN zones ON zones.id = listings.zone_id
  JOIN users ON users.id = listings.user_id
`;

function whereFor(filters: ListingFilters): { clauses: string[]; params: (string | number)[] } {
  const clauses: string[] = ["1 = 1"];
  const params: (string | number)[] = [];

  if (filters.zoneId !== undefined) {
    clauses.push("listings.zone_id = ?");
    params.push(filters.zoneId);
  }
  if (filters.operation) {
    clauses.push("listings.operation = ?");
    params.push(filters.operation);
  }
  if (filters.minPrice !== undefined) {
    clauses.push("listings.price >= ?");
    params.push(filters.minPrice);
  }
  if (filters.maxPrice !== undefined) {
    clauses.push("listings.price <= ?");
    params.push(filters.maxPrice);
  }
  if (filters.minRooms !== undefined) {
    clauses.push("listings.rooms >= ?");
    params.push(filters.minRooms);
  }
  if (filters.q) {
    clauses.push("listings.title LIKE ?");
    params.push(`%${filters.q}%`);
  }
  if (filters.ownerId !== undefined) {
    clauses.push("listings.user_id = ?");
    params.push(filters.ownerId);
  }

  return { clauses, params };
}

export const listingRepository = {
  search(filters: ListingFilters = {}): ListingRecord[] {
    const { clauses, params } = whereFor(filters);

    const sortColumn = SORT_COLUMNS[filters.sort ?? "createdAt"];
    const order = filters.order === "asc" ? "ASC" : "DESC";

    const pagination =
      filters.limit === undefined ? "" : " LIMIT ? OFFSET ?";
    const rows = getDb()
      .prepare(
        `${SELECT_SQL} WHERE ${clauses.join(" AND ")} ORDER BY ${sortColumn} ${order}, listings.id DESC${pagination}`,
      )
      .all(
        ...params,
        ...(filters.limit === undefined ? [] : [filters.limit, filters.offset ?? 0]),
      ) as unknown as ListingRow[];
    return rows.map(rowToListingRecord);
  },

  count(filters: ListingFilters = {}): number {
    const { clauses, params } = whereFor(filters);
    const row = getDb()
      .prepare(`SELECT COUNT(*) AS count FROM listings WHERE ${clauses.join(" AND ")}`)
      .get(...params) as { count: number };
    return row.count;
  },

  findById(id: number): ListingRecord | undefined {
    const row = getDb().prepare(`${SELECT_SQL} WHERE listings.id = ?`).get(id) as
      | ListingRow
      | undefined;
    return row ? rowToListingRecord(row) : undefined;
  },

  create(input: CreateListingInput): ListingRecord {
    const now = new Date().toISOString();
    const result = getDb()
      .prepare(
        `INSERT INTO listings (user_id, zone_id, title, description, operation, price, area_m2, rooms, bathrooms, floor, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        input.userId,
        input.zoneId,
        input.title,
        input.description ?? null,
        input.operation,
        input.price,
        input.areaM2,
        input.rooms,
        input.bathrooms,
        input.floor ?? null,
        now,
        now,
      );
    return this.findById(Number(result.lastInsertRowid))!;
  },

  update(id: number, input: UpdateListingInput): ListingRecord | undefined {
    const existing = this.findById(id);
    if (!existing) return undefined;

    const next = {
      zoneId: input.zoneId ?? existing.zoneId,
      title: input.title ?? existing.title,
      description: input.description !== undefined ? input.description : existing.description,
      operation: input.operation ?? existing.operation,
      price: input.price ?? existing.price,
      areaM2: input.areaM2 ?? existing.areaM2,
      rooms: input.rooms ?? existing.rooms,
      bathrooms: input.bathrooms ?? existing.bathrooms,
      floor: input.floor !== undefined ? input.floor : existing.floor,
    };
    const now = new Date().toISOString();

    getDb()
      .prepare(
        `UPDATE listings
         SET zone_id = ?, title = ?, description = ?, operation = ?, price = ?, area_m2 = ?, rooms = ?, bathrooms = ?, floor = ?, updated_at = ?
         WHERE id = ?`,
      )
      .run(
        next.zoneId,
        next.title,
        next.description,
        next.operation,
        next.price,
        next.areaM2,
        next.rooms,
        next.bathrooms,
        next.floor,
        now,
        id,
      );

    return this.findById(id);
  },

  remove(id: number): boolean {
    const result = getDb().prepare("DELETE FROM listings WHERE id = ?").run(id);
    return result.changes > 0;
  },
};
