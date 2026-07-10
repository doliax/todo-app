import type { Operation } from "../models/listing.js";

export type PriceVerdict = "por_debajo" | "en_mercado" | "por_encima" | "muy_por_encima";

export interface PriceAnalysis {
  /** €/m² del anuncio (venta) o €/m²/mes (alquiler). */
  pricePerM2: number;
  /** Precio de referencia de la zona para la misma operación. */
  referencePriceM2: number;
  /** Desviación porcentual respecto a la referencia (positiva = más caro). */
  deviationPct: number;
  verdict: PriceVerdict;
  label: string;
}

// Umbrales de desviación (%) sobre el precio de referencia de la zona.
const BELOW_MARKET_PCT = -10;
const ABOVE_MARKET_PCT = 10;
const FAR_ABOVE_MARKET_PCT = 25;

const VERDICT_LABELS: Record<PriceVerdict, string> = {
  por_debajo: "Por debajo del precio de la zona",
  en_mercado: "En línea con la zona",
  por_encima: "Por encima del precio de la zona",
  muy_por_encima: "Muy por encima del precio de la zona",
};

export function referencePriceFor(
  operation: Operation,
  zone: { saleRefPriceM2: number; rentRefPriceM2: number },
): number {
  return operation === "venta" ? zone.saleRefPriceM2 : zone.rentRefPriceM2;
}

export function analyzePrice(
  input: { price: number; areaM2: number },
  referencePriceM2: number,
): PriceAnalysis {
  const pricePerM2 = input.price / input.areaM2;
  const deviationPct = ((pricePerM2 - referencePriceM2) / referencePriceM2) * 100;

  let verdict: PriceVerdict;
  if (deviationPct <= BELOW_MARKET_PCT) verdict = "por_debajo";
  else if (deviationPct <= ABOVE_MARKET_PCT) verdict = "en_mercado";
  else if (deviationPct <= FAR_ABOVE_MARKET_PCT) verdict = "por_encima";
  else verdict = "muy_por_encima";

  return {
    pricePerM2: Math.round(pricePerM2 * 100) / 100,
    referencePriceM2,
    deviationPct: Math.round(deviationPct * 10) / 10,
    verdict,
    label: VERDICT_LABELS[verdict],
  };
}
