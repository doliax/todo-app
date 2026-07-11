import { h } from "preact";
import htm from "htm";
import { ApiError } from "../api";
import {
  LISTINGS_PER_PAGE,
  listingPage,
  listings,
  listingsTotal,
  loadListings,
} from "../state/listings";
import { showToast } from "../toast";
import { ListingCard } from "./ListingCard";

const html = htm.bind(h);

export function ListingList() {
  if (listings.value.length === 0) {
    return html`<p class="empty-state">
      No hay anuncios que cumplan los filtros. Prueba a ampliar la búsqueda o publica el primero.
    </p>`;
  }

  const totalPages = Math.ceil(listingsTotal.value / LISTINGS_PER_PAGE);

  function changePage(page: number) {
    void loadListings({ page }).catch((err: unknown) => {
      showToast(err instanceof ApiError ? err.message : "No se pudo cargar la página", "error");
    });
  }

  return html`
    <ul id="listing-list" aria-label="Resultados de la búsqueda">
      ${listings.value.map((listing) => html`<${ListingCard} key=${listing.id} listing=${listing} />`)}
    </ul>
    ${totalPages > 1
      ? html`<nav class="pagination" aria-label="Paginación de anuncios">
          <button
            type="button"
            class="secondary"
            disabled=${listingPage.value === 1}
            onClick=${() => changePage(listingPage.value - 1)}
          >
            Anterior
          </button>
          <span>Página ${listingPage.value} de ${totalPages} (${listingsTotal.value} anuncios)</span>
          <button
            type="button"
            class="secondary"
            disabled=${listingPage.value === totalPages}
            onClick=${() => changePage(listingPage.value + 1)}
          >
            Siguiente
          </button>
        </nav>`
      : null}
  `;
}
