import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "./api";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("api", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("parses a successful JSON response", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ id: 1, email: "a@b.com", displayName: "A" }),
    );

    const user = await api.auth.me();
    expect(user).toEqual({ id: 1, email: "a@b.com", displayName: "A" });
  });

  it("returns undefined for a 204 response", async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 204 }));
    await expect(api.auth.logout()).resolves.toBeUndefined();
  });

  it("throws ApiError with the server message on failure", async () => {
    vi.mocked(fetch).mockResolvedValue(
      jsonResponse({ error: "Credenciales inválidas" }, 401),
    );

    await expect(api.auth.login("a@b.com", "bad")).rejects.toThrow(ApiError);
  });

  it("lista las zonas con credenciales", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse([{ id: 1, name: "Russafa" }]));

    const zones = await api.zones.list();
    expect(zones).toHaveLength(1);
    expect(fetch).toHaveBeenCalledWith(
      "/api/zones",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("construye la query de búsqueda omitiendo filtros vacíos", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse([]));

    await api.listings.search({
      zoneId: 3,
      operation: "venta",
      minPrice: undefined,
      minRooms: 2,
      sort: "price",
      order: "asc",
    });

    expect(fetch).toHaveBeenCalledWith(
      "/api/listings?zoneId=3&operation=venta&minRooms=2&sort=price&order=asc",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("publica un anuncio con POST y body JSON", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ id: 9 }, 201));

    await api.listings.create({
      zoneId: 1,
      title: "Piso de prueba",
      operation: "alquiler",
      price: 900,
      areaM2: 70,
      rooms: 2,
      bathrooms: 1,
    });

    expect(fetch).toHaveBeenCalledWith(
      "/api/listings",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        body: JSON.stringify({
          zoneId: 1,
          title: "Piso de prueba",
          operation: "alquiler",
          price: 900,
          areaM2: 70,
          rooms: 2,
          bathrooms: 1,
        }),
      }),
    );
  });

  it("crea una opinión sobre una zona", async () => {
    vi.mocked(fetch).mockResolvedValue(jsonResponse({ id: 4, rating: 5 }, 201));

    const review = await api.reviews.create(7, 5, "Genial");
    expect(review).toEqual({ id: 4, rating: 5 });
    expect(fetch).toHaveBeenCalledWith(
      "/api/zones/7/reviews",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ rating: 5, comment: "Genial" }),
      }),
    );
  });

  it("elimina una opinión con DELETE", async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 204 }));

    await api.reviews.remove(4);
    expect(fetch).toHaveBeenCalledWith(
      "/api/reviews/4",
      expect.objectContaining({ method: "DELETE", credentials: "include" }),
    );
  });
});
