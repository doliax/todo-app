import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../api";
import type { Zone, ZoneDetail } from "../types";
import { reviews } from "./reviews";
import { selectedZone, selectedZoneId, selectZone, zoneDetail, zones } from "./zones";

vi.mock("../api", () => ({
  api: {
    zones: {
      list: vi.fn(),
      get: vi.fn(),
      reviews: vi.fn(),
    },
    listings: {
      search: vi.fn(),
    },
  },
}));

const zone = { id: 1, name: "Russafa" } as Zone;
const detail = { id: 1, name: "Russafa", market: { venta: null, alquiler: null } } as ZoneDetail;

describe("state/zones", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    zones.value = [zone];
    selectedZoneId.value = null;
    zoneDetail.value = null;
    reviews.value = [];
    vi.mocked(api.listings.search).mockResolvedValue({ items: [], total: 0 });
    vi.mocked(api.zones.get).mockResolvedValue(detail);
    vi.mocked(api.zones.reviews).mockResolvedValue([]);
  });

  it("al seleccionar una zona carga su detalle, sus anuncios y sus opiniones", async () => {
    await selectZone(1);

    expect(selectedZoneId.value).toBe(1);
    expect(selectedZone.value).toEqual(zone);
    expect(zoneDetail.value).toEqual(detail);
    expect(api.zones.get).toHaveBeenCalledWith(1);
    expect(api.zones.reviews).toHaveBeenCalledWith(1);
    expect(api.listings.search).toHaveBeenCalledWith(
      expect.objectContaining({ zoneId: 1 }),
      expect.any(AbortSignal),
    );
  });

  it("al volver a 'todas las zonas' limpia detalle y opiniones y recarga anuncios", async () => {
    await selectZone(1);
    await selectZone(null);

    expect(selectedZoneId.value).toBeNull();
    expect(zoneDetail.value).toBeNull();
    expect(reviews.value).toEqual([]);
    expect(api.listings.search).toHaveBeenLastCalledWith(
      expect.objectContaining({ zoneId: undefined }),
      expect.any(AbortSignal),
    );
  });

  it("no relanza peticiones si la zona ya está seleccionada", async () => {
    await selectZone(1);
    vi.clearAllMocks();

    await selectZone(1);
    expect(api.zones.get).not.toHaveBeenCalled();
  });
});
