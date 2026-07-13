const euros = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0 });
const eurosDecimal = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });

/** Precio de un anuncio con su unidad: "250.000 €" o "1.100 €/mes". */
export function formatPrice(price: number, operation: "venta" | "alquiler"): string {
  return `${euros.format(price)} ${operation === "alquiler" ? "€/mes" : "€"}`;
}

/** €/m² con hasta 2 decimales (los alquileres de referencia los usan). */
export function formatPricePerM2(value: number): string {
  return `${eurosDecimal.format(value)} €/m²`;
}

const longDate = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "long",
  year: "numeric",
});
const shortDate = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** "9 de julio de 2026" — para fichas de detalle. */
export function formatLongDate(iso: string): string {
  return longDate.format(new Date(iso));
}

/** "9 jul 2026" — para cabeceras compactas (opiniones). */
export function formatShortDate(iso: string): string {
  return shortDate.format(new Date(iso));
}
