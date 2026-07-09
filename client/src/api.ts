import type { Listing, Operation, Review, User, Zone, ZoneDetail } from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type ListingSort = "createdAt" | "price" | "pricePerM2" | "areaM2";

export interface ListingSearchFilters {
  zoneId?: number;
  operation?: Operation;
  minPrice?: number;
  maxPrice?: number;
  minRooms?: number;
  q?: string;
  sort?: ListingSort;
  order?: "asc" | "desc";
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

async function handle<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;

  const contentType = res.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json") ? await res.json() : undefined;

  if (!res.ok) {
    const message = payload?.error ?? `Error ${res.status}`;
    throw new ApiError(message, res.status);
  }

  return payload as T;
}

function jsonRequest(url: string, method: string, body?: unknown): Promise<Response> {
  return fetch(url, {
    method,
    credentials: "include",
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export const api = {
  auth: {
    async me(): Promise<User> {
      return handle<User>(await fetch("/api/auth/me", { credentials: "include" }));
    },

    async login(email: string, password: string): Promise<User> {
      return handle<User>(await jsonRequest("/api/auth/login", "POST", { email, password }));
    },

    async register(email: string, password: string, displayName: string): Promise<User> {
      return handle<User>(
        await jsonRequest("/api/auth/register", "POST", { email, password, displayName }),
      );
    },

    async logout(): Promise<void> {
      return handle<void>(await jsonRequest("/api/auth/logout", "POST"));
    },
  },

  zones: {
    async list(): Promise<Zone[]> {
      return handle<Zone[]>(await fetch("/api/zones", { credentials: "include" }));
    },

    async get(id: number): Promise<ZoneDetail> {
      return handle<ZoneDetail>(await fetch(`/api/zones/${id}`, { credentials: "include" }));
    },

    async reviews(id: number): Promise<Review[]> {
      return handle<Review[]>(
        await fetch(`/api/zones/${id}/reviews`, { credentials: "include" }),
      );
    },
  },

  reviews: {
    async create(zoneId: number, rating: number, comment: string): Promise<Review> {
      return handle<Review>(
        await jsonRequest(`/api/zones/${zoneId}/reviews`, "POST", { rating, comment }),
      );
    },

    async update(
      id: number,
      updates: Partial<Pick<Review, "rating" | "comment">>,
    ): Promise<Review> {
      return handle<Review>(await jsonRequest(`/api/reviews/${id}`, "PATCH", updates));
    },

    async remove(id: number): Promise<void> {
      return handle<void>(await jsonRequest(`/api/reviews/${id}`, "DELETE"));
    },
  },

  listings: {
    async search(filters: ListingSearchFilters = {}): Promise<Listing[]> {
      const qs = buildQuery({ ...filters });
      return handle<Listing[]>(await fetch(`/api/listings${qs}`, { credentials: "include" }));
    },

    async get(id: number): Promise<Listing> {
      return handle<Listing>(await fetch(`/api/listings/${id}`, { credentials: "include" }));
    },

    async create(input: ListingInput): Promise<Listing> {
      return handle<Listing>(await jsonRequest("/api/listings", "POST", input));
    },

    async update(id: number, updates: Partial<ListingInput>): Promise<Listing> {
      return handle<Listing>(await jsonRequest(`/api/listings/${id}`, "PATCH", updates));
    },

    async remove(id: number): Promise<void> {
      return handle<void>(await jsonRequest(`/api/listings/${id}`, "DELETE"));
    },
  },
};
