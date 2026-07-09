import { h } from "preact";
import htm from "htm";
import { ApiError, type ListingSort } from "../api";
import {
  loadListings,
  maxPriceFilter,
  minPriceFilter,
  minRoomsFilter,
  operationFilter,
  searchQuery,
  sortBy,
  sortOrder,
} from "../state/listings";
import { showToast } from "../toast";
import type { Operation } from "../types";

const html = htm.bind(h);

function reload() {
  loadListings().catch((err: unknown) => {
    showToast(err instanceof ApiError ? err.message : "No se pudo buscar", "error");
  });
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
          reload();
        }}
      />
      <select
        aria-label="Operación"
        value=${operationFilter.value}
        onChange=${(e: Event) => {
          operationFilter.value = (e.target as HTMLSelectElement).value as Operation | "";
          reload();
        }}
      >
        <option value="">Venta y alquiler</option>
        <option value="venta">Venta</option>
        <option value="alquiler">Alquiler</option>
      </select>
      <input
        type="number"
        min="0"
        aria-label="Precio mínimo"
        placeholder="Precio mín."
        value=${minPriceFilter.value}
        onInput=${(e: InputEvent) => {
          minPriceFilter.value = (e.target as HTMLInputElement).value;
          reload();
        }}
      />
      <input
        type="number"
        min="0"
        aria-label="Precio máximo"
        placeholder="Precio máx."
        value=${maxPriceFilter.value}
        onInput=${(e: InputEvent) => {
          maxPriceFilter.value = (e.target as HTMLInputElement).value;
          reload();
        }}
      />
      <select
        aria-label="Habitaciones mínimas"
        value=${minRoomsFilter.value}
        onChange=${(e: Event) => {
          minRoomsFilter.value = (e.target as HTMLSelectElement).value;
          reload();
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
          reload();
        }}
      >
        <option value="createdAt">Más recientes</option>
        <option value="price">Precio</option>
        <option value="pricePerM2">€/m²</option>
        <option value="areaM2">Superficie</option>
      </select>
      <button
        type="button"
        class="sort-order-toggle"
        aria-label="Invertir orden"
        title=${sortOrder.value === "asc" ? "Ascendente" : "Descendente"}
        onClick=${() => {
          sortOrder.value = sortOrder.value === "asc" ? "desc" : "asc";
          reload();
        }}
      >
        ${sortOrder.value === "asc" ? "↑" : "↓"}
      </button>
    </div>
  `;
}
