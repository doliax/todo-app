import { computed, signal } from "@preact/signals";
import { api } from "../api";
import type { Zone, ZoneDetail } from "../types";
import { loadListings } from "./listings";
import { loadReviews, reviews } from "./reviews";

export const zones = signal<Zone[]>([]);
/** null = buscar en todas las zonas. */
export const selectedZoneId = signal<number | null>(null);
export const zoneDetail = signal<ZoneDetail | null>(null);

export const selectedZone = computed(
  () => zones.value.find((z) => z.id === selectedZoneId.value) ?? null,
);

export async function loadZones(): Promise<void> {
  zones.value = await api.zones.list();
}

export async function selectZone(id: number | null): Promise<void> {
  if (id === selectedZoneId.value) return;
  selectedZoneId.value = id;
  zoneDetail.value = null;

  if (id === null) {
    reviews.value = [];
    await loadListings({ reset: true });
    return;
  }

  const [detail] = await Promise.all([api.zones.get(id), loadListings({ reset: true }), loadReviews(id)]);
  zoneDetail.value = detail;
}

/**
 * Recarga los agregados (contadores, medias, valoración) tras publicar o
 * eliminar un anuncio u opinión. Los componentes la llaman después de mutar.
 */
export async function refreshZoneData(): Promise<void> {
  const id = selectedZoneId.value;
  const [list, detail] = await Promise.all([
    api.zones.list(),
    id !== null ? api.zones.get(id) : Promise.resolve(null),
  ]);
  zones.value = list;
  zoneDetail.value = detail;
}
