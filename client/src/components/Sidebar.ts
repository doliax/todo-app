import { h } from "preact";
import htm from "htm";
import { ApiError } from "../api";
import { selectedZoneId, selectZone, zones } from "../state/zones";
import { showToast } from "../toast";
import type { Zone } from "../types";

const html = htm.bind(h);

function handleSelect(id: number | null) {
  selectZone(id).catch((err: unknown) => {
    showToast(err instanceof ApiError ? err.message : "No se pudo cargar la zona", "error");
  });
}

function ZoneItem({ zone }: { zone: Zone }) {
  const active = selectedZoneId.value === zone.id;
  return html`
    <li class="zone-item ${active ? "active" : ""}">
      <button type="button" class="zone-select" onClick=${() => handleSelect(zone.id)}>
        <span class="zone-name">${zone.name}</span>
        <span class="zone-hint">
          ${zone.saleRefPriceM2.toLocaleString("es-ES")} €/m²
          ${zone.avgRating !== null ? ` · ★ ${zone.avgRating}` : ""}
        </span>
      </button>
    </li>
  `;
}

export function Sidebar() {
  return html`
    <aside class="sidebar" aria-label="Zonas de València">
      <h2 class="sidebar-title">Zonas de València</h2>
      <ul class="zone-list">
        <li class="zone-item ${selectedZoneId.value === null ? "active" : ""}">
          <button type="button" class="zone-select" onClick=${() => handleSelect(null)}>
            <span class="zone-name">Todas las zonas</span>
          </button>
        </li>
        ${zones.value.map((zone) => html`<${ZoneItem} key=${zone.id} zone=${zone} />`)}
      </ul>
    </aside>
  `;
}
