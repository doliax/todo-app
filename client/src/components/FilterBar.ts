import { h } from "preact";
import htm from "htm";
import { ApiError, type ListingSort } from "../api";
import {
  loadListings,
  maxPriceFilter,
  minPriceFilter,
  minRoomsFilter,
  onlyMineFilter,
  operationFilter,
  searchQuery,
  sortBy,
  sortOrder,
} from "../state/listings";
import { showToast } from "../toast";
import type { Operation } from "../types";

const html = htm.bind(h);

let reloadTimer: ReturnType<typeof setTimeout> | undefined;

function reloadNow() {
  if (reloadTimer) clearTimeout(reloadTimer);
  reloadTimer = undefined;
  loadListings({ reset: true }).catch((err: unknown) => {
    showToast(err instanceof ApiError ? err.message : "No se pudo buscar", "error");
  });
}

// Solo para los campos que se escriben (texto y precios): agrupa el tecleo en
// una petición. Los selects y el toggle de orden reaccionan al instante.
function scheduleReload() {
  if (reloadTimer) clearTimeout(reloadTimer);
  reloadTimer = setTimeout(reloadNow, 250);
}

export function FilterBar() {
  return html`
    <div class="filter-bar" role="search" aria-label="Filtrar anuncios">
      <input
        type="search"
        aria-label="Buscar anuncios"
        placeholder="Buscar por título…"
        value=${searchQuery.value}
        onInput=${(e: InputEvent) => {
          searchQuery.value = (e.target as HTMLInputElement).value;
          scheduleReload();
        }}
      />
      <select
        aria-label="Operación"
        value=${operationFilter.value}
        onChange=${(e: Event) => {
          operationFilter.value = (e.target as HTMLSelectElement).value as Operation | "";
          reloadNow();
        }}
      >
        <option value="">Venta y alquiler</option>
        <option value="venta">Venta</option>
        <option value="alquiler">Alquiler</option>
      </select>
      <input
        type="number"
        min="1"
        aria-label="Precio mínimo"
        placeholder="Precio mín."
        value=${minPriceFilter.value}
        onInput=${(e: InputEvent) => {
          minPriceFilter.value = (e.target as HTMLInputElement).value;
          scheduleReload();
        }}
      />
      <input
        type="number"
        min="1"
        aria-label="Precio máximo"
        placeholder="Precio máx."
        value=${maxPriceFilter.value}
        onInput=${(e: InputEvent) => {
          maxPriceFilter.value = (e.target as HTMLInputElement).value;
          scheduleReload();
        }}
      />
      <select
        aria-label="Habitaciones mínimas"
        value=${minRoomsFilter.value}
        onChange=${(e: Event) => {
          minRoomsFilter.value = (e.target as HTMLSelectElement).value;
          reloadNow();
        }}
      >
        <option value="">Cualquier tamaño</option>
        <option value="1">1+ hab.</option>
        <option value="2">2+ hab.</option>
        <option value="3">3+ hab.</option>
        <option value="4">4+ hab.</option>
      </select>
      <select
        aria-label="Ordenar por"
        value=${sortBy.value}
        onChange=${(e: Event) => {
          sortBy.value = (e.target as HTMLSelectElement).value as ListingSort;
          reloadNow();
        }}
      >
        <option value="createdAt">Más recientes</option>
        <option value="price">Precio</option>
        <option value="pricePerM2">€/m²</option>
        <option value="areaM2">Superficie</option>
      </select>
      <button
        type="button"
        class="filter-toggle ${onlyMineFilter.value ? "active" : ""}"
        aria-pressed=${onlyMineFilter.value}
        onClick=${() => {
          onlyMineFilter.value = !onlyMineFilter.value;
          reloadNow();
        }}
      >
        Mis anuncios
      </button>
      <button
        type="button"
        class="sort-order-toggle"
        aria-label="Invertir orden"
        title=${sortOrder.value === "asc" ? "Ascendente" : "Descendente"}
        onClick=${() => {
          sortOrder.value = sortOrder.value === "asc" ? "desc" : "asc";
          reloadNow();
        }}
      >
        ${sortOrder.value === "asc" ? "↑" : "↓"}
      </button>
    </div>
  `;
}
