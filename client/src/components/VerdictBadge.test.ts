import { h } from "preact";
import htm from "htm";
import { cleanup, render, screen } from "@testing-library/preact";
import { afterEach, describe, expect, it } from "vitest";
import type { PriceAnalysis } from "../types";
import { VerdictBadge } from "./VerdictBadge";

const html = htm.bind(h);

function analysis(overrides: Partial<PriceAnalysis>): PriceAnalysis {
  return {
    pricePerM2: 3000,
    referencePriceM2: 3000,
    deviationPct: 0,
    verdict: "en_mercado",
    label: "En línea con la zona",
    ...overrides,
  };
}

describe("VerdictBadge", () => {
  afterEach(() => {
    cleanup();
  });

  it("muestra la etiqueta y la desviación con signo para precios caros", () => {
    render(
      html`<${VerdictBadge}
        analysis=${analysis({
          deviationPct: 32.5,
          verdict: "muy_por_encima",
          label: "Muy por encima del precio de la zona",
        })}
      />`,
    );

    const badge = screen.getByText(/Muy por encima del precio de la zona/);
    expect(badge.textContent).toContain("+32.5%");
    expect(badge.className).toContain("verdict-muy_por_encima");
  });

  it("muestra la desviación negativa tal cual para precios baratos", () => {
    render(
      html`<${VerdictBadge}
        analysis=${analysis({
          deviationPct: -18,
          verdict: "por_debajo",
          label: "Por debajo del precio de la zona",
        })}
      />`,
    );

    const badge = screen.getByText(/Por debajo del precio de la zona/);
    expect(badge.textContent).toContain("(-18%)");
    expect(badge.className).toContain("verdict-por_debajo");
  });
});
