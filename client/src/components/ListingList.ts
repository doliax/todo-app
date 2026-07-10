import { h } from "preact";
import htm from "htm";
import { listings } from "../state/listings";
import { ListingCard } from "./ListingCard";

const html = htm.bind(h);

export function ListingList() {
  if (listings.value.length === 0) {
    return html`<p class="empty-state">
      No hay anuncios que cumplan los filtros. Prueba a ampliar la búsqueda o publica el primero.
    </p>`;
  }

  return html`
    <ul id="listing-list" aria-label="Resultados de la búsqueda">
      ${listings.value.map((listing) => html`<${ListingCard} key=${listing.id} listing=${listing} />`)}
    </ul>
  `;
}
