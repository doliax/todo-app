import { h } from "preact";
import { useEffect } from "preact/hooks";
import htm from "htm";
import { ApiError, api } from "../api";
import { formatPrice, formatPricePerM2 } from "../format";
import { currentUser } from "../state/auth";
import { closeListingDetail, openListing, removeListing } from "../state/listings";
import { refreshZoneData, selectZone } from "../state/zones";
import { showToast } from "../toast";
import type { PriceAnalysis } from "../types";
import { ListingPhoto } from "./ListingPhoto";
import { VerdictBadge } from "./VerdictBadge";

const html = htm.bind(h);

function analysisText(a: PriceAnalysis): string {
  if (a.verdict === "en_mercado") {
    return `El precio está en línea con la referencia de la zona (${formatPricePerM2(a.referencePriceM2)}).`;
  }
  const direction = a.deviationPct > 0 ? "por encima de" : "por debajo de";
  return `Sale a ${formatPricePerM2(a.pricePerM2)}, un ${Math.abs(a.deviationPct)}% ${direction} la referencia de la zona (${formatPricePerM2(a.referencePriceM2)}).`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function ListingDetailPanel() {
  const listing = openListing.value;

  useEffect(() => {
    if (!listing) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeListingDetail();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listing !== null]);

  if (!listing) return null;
  const own = listing.userId === currentUser.value?.id;

  async function goToZone() {
    try {
      await selectZone(listing!.zoneId);
      closeListingDetail();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo cargar la zona", "error");
    }
  }

  async function remove() {
    try {
      await api.listings.remove(listing!.id);
      closeListingDetail();
      await removeListing(listing!.id);
      await refreshZoneData();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo eliminar el anuncio", "error");
    }
  }

  return html`
    <div class="listing-detail-overlay" onClick=${closeListingDetail}>
      <aside
        class="listing-detail-panel"
        role="dialog"
        aria-modal="true"
        aria-label='Detalle de "${listing.title}"'
        onClick=${(e: Event) => e.stopPropagation()}
      >
        <div class="listing-detail-header">
          <h2>${listing.title}</h2>
          <button type="button" class="close-panel" aria-label="Cerrar detalle" onClick=${closeListingDetail}>
            ✕
          </button>
        </div>

        <${ListingPhoto} listing=${listing} />

        <div class="listing-detail-price">
          <span class="listing-price">${formatPrice(listing.price, listing.operation)}</span>
          <span class="operation-badge operation-${listing.operation}">
            ${listing.operation === "venta" ? "Venta" : "Alquiler"}
          </span>
        </div>

        <div class="listing-detail-analysis">
          <${VerdictBadge} analysis=${listing.analysis} />
          <p class="detail-analysis-text">${analysisText(listing.analysis)}</p>
        </div>

        <dl class="detail-grid">
          <div>
            <dt>Zona</dt>
            <dd>${listing.zoneName} · ${listing.zoneDistrict}</dd>
          </div>
          <div>
            <dt>Superficie</dt>
            <dd>${listing.areaM2} m²</dd>
          </div>
          <div>
            <dt>Habitaciones</dt>
            <dd>${listing.rooms}</dd>
          </div>
          <div>
            <dt>Baños</dt>
            <dd>${listing.bathrooms}</dd>
          </div>
          <div>
            <dt>Planta</dt>
            <dd>${listing.floor === null ? "—" : listing.floor === 0 ? "Bajo" : `${listing.floor}ª`}</dd>
          </div>
          <div>
            <dt>€/m²</dt>
            <dd>${formatPricePerM2(listing.analysis.pricePerM2)}</dd>
          </div>
          <div>
            <dt>Anunciante</dt>
            <dd>${listing.ownerName}${own ? " (tú)" : ""}</dd>
          </div>
          <div>
            <dt>Publicado</dt>
            <dd>${formatDate(listing.createdAt)}</dd>
          </div>
        </dl>

        ${listing.description
          ? html`<p class="listing-description">${listing.description}</p>`
          : null}

        <div class="listing-detail-actions">
          <button type="button" onClick=${() => void goToZone()}>Ver zona y opiniones</button>
          ${own
            ? html`<button type="button" class="panel-delete" onClick=${() => void remove()}>
                Eliminar anuncio
              </button>`
            : null}
        </div>
      </aside>
    </div>
  `;
}
