import { h } from "preact";
import htm from "htm";
import { cleanup, fireEvent, render, screen } from "@testing-library/preact";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { currentUser } from "../state/auth";
import { listings, openListingId } from "../state/listings";
import type { Listing } from "../types";
import { ListingDetailPanel } from "./ListingDetailPanel";

const html = htm.bind(h);

const sample: Listing = {
  id: 7,
  userId: 3,
  zoneId: 2,
  zoneName: "Russafa",
  zoneDistrict: "L'Eixample",
  ownerName: "María G.",
  title: "Piso con balcón a la calle Cuba",
  description: "Reformado en 2024, muy luminoso.",
  operation: "venta",
  price: 300_000,
  areaM2: 100,
  rooms: 3,
  bathrooms: 2,
  floor: 4,
  analysis: {
    pricePerM2: 3000,
    referencePriceM2: 3350,
    deviationPct: -10.4,
    verdict: "por_debajo",
    label: "Por debajo del precio de la zona",
  },
  createdAt: "2026-07-09T10:00:00.000Z",
  updatedAt: "2026-07-09T10:00:00.000Z",
};

describe("ListingDetailPanel", () => {
  beforeEach(() => {
    listings.value = [sample];
    openListingId.value = null;
    currentUser.value = null;
  });

  afterEach(() => {
    cleanup();
  });

  it("no se muestra si no hay ningún anuncio abierto", () => {
    const { container } = render(html`<${ListingDetailPanel} />`);
    expect(container.querySelector(".listing-detail-panel")).toBeNull();
  });

  it("muestra la ficha completa del anuncio abierto", () => {
    openListingId.value = 7;
    render(html`<${ListingDetailPanel} />`);

    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("Piso con balcón a la calle Cuba");
    expect(dialog.textContent).toContain("María G.");
    expect(dialog.textContent).toContain("Por debajo del precio de la zona");
    expect(dialog.textContent).toContain("100 m²");
    expect(dialog.textContent).toContain("4ª");
    expect(dialog.textContent).toContain("Reformado en 2024, muy luminoso.");
  });

  it("el botón de cerrar limpia la selección", () => {
    openListingId.value = 7;
    render(html`<${ListingDetailPanel} />`);

    fireEvent.click(screen.getByRole("button", { name: "Cerrar detalle" }));
    expect(openListingId.value).toBeNull();
  });

  it("solo ofrece eliminar cuando el anuncio es propio", () => {
    openListingId.value = 7;
    currentUser.value = { id: 3, email: "m@example.com", displayName: "María G." } as never;
    render(html`<${ListingDetailPanel} />`);

    expect(screen.getByRole("button", { name: "Eliminar anuncio" })).toBeTruthy();
    expect(screen.getByRole("dialog").textContent).toContain("María G. (tú)");
  });
});
