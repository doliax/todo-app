import { describe, expect, it } from "vitest";
import { analyzePrice, referencePriceFor } from "../../src/services/priceAnalysis.js";

const zone = { saleRefPriceM2: 3000, rentRefPriceM2: 15 };

describe("referencePriceFor", () => {
  it("usa el precio de venta para la operación 'venta'", () => {
    expect(referencePriceFor("venta", zone)).toBe(3000);
  });

  it("usa el precio de alquiler para la operación 'alquiler'", () => {
    expect(referencePriceFor("alquiler", zone)).toBe(15);
  });
});

describe("analyzePrice", () => {
  it("marca 'por_debajo' cuando el €/m² está un 10% o más por debajo de la referencia", () => {
    const analysis = analyzePrice({ price: 200_000, areaM2: 100 }, 3000);
    expect(analysis.pricePerM2).toBe(2000);
    expect(analysis.deviationPct).toBe(-33.3);
    expect(analysis.verdict).toBe("por_debajo");
  });

  it("marca 'en_mercado' dentro de la banda de ±10%", () => {
    expect(analyzePrice({ price: 300_000, areaM2: 100 }, 3000).verdict).toBe("en_mercado");
    expect(analyzePrice({ price: 320_000, areaM2: 100 }, 3000).verdict).toBe("en_mercado");
    expect(analyzePrice({ price: 280_000, areaM2: 100 }, 3000).verdict).toBe("en_mercado");
  });

  it("marca 'por_encima' entre +10% y +25%", () => {
    const analysis = analyzePrice({ price: 360_000, areaM2: 100 }, 3000);
    expect(analysis.deviationPct).toBe(20);
    expect(analysis.verdict).toBe("por_encima");
  });

  it("marca 'muy_por_encima' a partir de +25%", () => {
    const analysis = analyzePrice({ price: 400_000, areaM2: 100 }, 3000);
    expect(analysis.deviationPct).toBe(33.3);
    expect(analysis.verdict).toBe("muy_por_encima");
  });

  it("trata los límites exactos como el tramo inferior (-10 → por_debajo, +10 → en_mercado, +25 → por_encima)", () => {
    expect(analyzePrice({ price: 270_000, areaM2: 100 }, 3000).verdict).toBe("por_debajo");
    expect(analyzePrice({ price: 330_000, areaM2: 100 }, 3000).verdict).toBe("en_mercado");
    expect(analyzePrice({ price: 375_000, areaM2: 100 }, 3000).verdict).toBe("por_encima");
  });

  it("redondea €/m² a 2 decimales y la desviación a 1", () => {
    const analysis = analyzePrice({ price: 855_000, areaM2: 73 }, 3000);
    expect(analysis.pricePerM2).toBe(11712.33);
    expect(analysis.deviationPct).toBe(290.4);
  });

  it("funciona con precios de alquiler (€/mes contra €/m²/mes)", () => {
    const analysis = analyzePrice({ price: 1200, areaM2: 80 }, 15);
    expect(analysis.pricePerM2).toBe(15);
    expect(analysis.verdict).toBe("en_mercado");
  });

  it("incluye una etiqueta legible para cada veredicto", () => {
    expect(analyzePrice({ price: 300_000, areaM2: 100 }, 3000).label).toBe(
      "En línea con la zona",
    );
    expect(analyzePrice({ price: 100_000, areaM2: 100 }, 3000).label).toBe(
      "Por debajo del precio de la zona",
    );
  });
});
