import { h } from "preact";
import htm from "htm";
import type { PriceAnalysis } from "../types";

const html = htm.bind(h);

/** Veredicto de precio calculado por el servidor frente a la zona. */
export function VerdictBadge({ analysis }: { analysis: PriceAnalysis }) {
  const sign = analysis.deviationPct > 0 ? "+" : "";
  return html`
    <span class="verdict-badge verdict-${analysis.verdict}">
      ${analysis.label} (${sign}${analysis.deviationPct}%)
    </span>
  `;
}
