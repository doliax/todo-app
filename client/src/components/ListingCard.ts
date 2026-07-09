import { h } from "preact";
import htm from "htm";
import { ApiError, api } from "../api";
import { formatPrice, formatPricePerM2 } from "../format";
import { currentUser } from "../state/auth";
import { removeListing } from "../state/listings";
import { refreshZoneData } from "../state/zones";
import { showToast } from "../toast";
import type { Listing } from "../types";
import { ListingPhoto } from "./ListingPhoto";
import { VerdictBadge } from "./VerdictBadge";

const html = htm.bind(h);

export function ListingCard({ listing }: { listing: Listing }) {
  const own = listing.userId === currentUser.value?.id;

  async function remove() {
    try {
      await api.listings.remove(listing.id);
      removeListing(listing.id);
      await refreshZoneData();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo eliminar el anuncio", "error");
    }
  }

  return html`
    <li class="listing">
      <${ListingPhoto} listing=${listing} />
      <div class="listing-body">
      <div class="listing-header">
        <h3 class="listing-title">${listing.title}</h3>
        <span class="listing-price">${formatPrice(listing.price, listing.operation)}</span>
      </div>

      <div class="listing-meta">
        <span class="operation-badge operation-${listing.operation}">
          ${listing.operation === "venta" ? "Venta" : "Alquiler"}
        </span>
        <span>${listing.zoneName} · ${listing.zoneDistrict}</span>
        <span>${listing.areaM2} m²</span>
        <span>${listing.rooms} hab.</span>
        <span>${listing.bathrooms} ${listing.bathrooms === 1 ? "baño" : "baños"}</span>
        ${listing.floor !== null
          ? html`<span>${listing.floor === 0 ? "Bajo" : `${listing.floor}ª planta`}</span>`
          : null}
      </div>

      <div class="listing-analysis">
        <${VerdictBadge} analysis=${listing.analysis} />
        <span class="listing-ppm2">
          ${formatPricePerM2(listing.analysis.pricePerM2)} · referencia de la zona
          ${" " + formatPricePerM2(listing.analysis.referencePriceM2)}
        </span>
      </div>

      ${listing.description ? html`<p class="listing-description">${listing.description}</p>` : null}
      ${own
        ? html`<div class="listing-actions">
            <span class="own-badge">Tu anuncio</span>
            <button
              type="button"
              class="delete"
              aria-label='Eliminar "${listing.title}"'
              onClick=${() => void remove()}
            >
              Eliminar
            </button>
          </div>`
        : null}
      </div>
    </li>
  `;
}
