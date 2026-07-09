import { h } from "preact";
import htm from "htm";
import { formatPricePerM2 } from "../format";
import { selectedZone, zoneDetail } from "../state/zones";
import type { OperationStats } from "../types";
import { RatingStars } from "./RatingStars";
import { ReviewSection } from "./ReviewSection";

const html = htm.bind(h);

function PriceCard({
  label,
  reference,
  stats,
  unit,
}: {
  label: string;
  reference: number;
  stats: OperationStats | null;
  unit: string;
}) {
  return html`
    <div class="price-card">
      <span class="price-card-label">${label}</span>
      <strong class="price-card-value">${formatPricePerM2(reference)}${unit}</strong>
      <span class="price-card-hint">
        ${stats
          ? `Media real: ${formatPricePerM2(stats.avgPricePerM2)}${unit} (${stats.count} ${
              stats.count === 1 ? "anuncio" : "anuncios"
            })`
          : "Sin anuncios todavía"}
      </span>
    </div>
  `;
}

export function ZonePanel() {
  const zone = selectedZone.value;
  if (!zone) return null;
  const detail = zoneDetail.value;

  return html`
    <section class="zone-panel" aria-label="Información de ${zone.name}">
      <div class="zone-panel-header">
        <div>
          <h2>${zone.name}</h2>
          <span class="zone-district">Distrito: ${zone.district}</span>
        </div>
        <div class="zone-rating">
          ${zone.avgRating !== null
            ? html`<${RatingStars} rating=${zone.avgRating} />
                <span class="zone-rating-count">
                  ${zone.avgRating} · ${zone.reviewCount}
                  ${zone.reviewCount === 1 ? "opinión" : "opiniones"}
                </span>`
            : html`<span class="zone-rating-count">Sin opiniones todavía</span>`}
        </div>
      </div>

      <p class="zone-description">${zone.description}</p>

      <div class="zone-prices">
        <${PriceCard}
          label="Venta · referencia de la zona"
          reference=${zone.saleRefPriceM2}
          stats=${detail?.market.venta ?? null}
          unit=""
        />
        <${PriceCard}
          label="Alquiler · referencia de la zona"
          reference=${zone.rentRefPriceM2}
          stats=${detail?.market.alquiler ?? null}
          unit="/mes"
        />
      </div>

      <${ReviewSection} zoneId=${zone.id} />
    </section>
  `;
}
