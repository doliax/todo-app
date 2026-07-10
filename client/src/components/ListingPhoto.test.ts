import { h } from "preact";
import htm from "htm";
import { cleanup, render } from "@testing-library/preact";
import { afterEach, describe, expect, it } from "vitest";
import type { Listing } from "../types";
import { ListingPhoto } from "./ListingPhoto";

const html = htm.bind(h);

function listing(overrides: Partial<Listing> = {}): Listing {
  return { id: 1, zoneId: 2, rooms: 3, floor: 2, ...overrides } as Listing;
}

describe("ListingPhoto", () => {
  afterEach(() => {
    cleanup();
  });

  it("dibuja una ilustración SVG oculta para lectores de pantalla", () => {
    const { container } = render(html`<${ListingPhoto} listing=${listing()} />`);

    const photo = container.querySelector(".listing-photo");
    expect(photo?.getAttribute("aria-hidden")).toBe("true");
    expect(photo?.querySelector("svg")).not.toBeNull();
  });

  it("es determinista: el mismo anuncio produce siempre la misma imagen", () => {
    const first = render(html`<${ListingPhoto} listing=${listing()} />`).container.innerHTML;
    cleanup();
    const second = render(html`<${ListingPhoto} listing=${listing()} />`).container.innerHTML;

    expect(second).toBe(first);
  });

  it("anuncios distintos producen imágenes distintas", () => {
    const first = render(html`<${ListingPhoto} listing=${listing({ id: 1 })} />`).container
      .innerHTML;
    cleanup();
    const second = render(html`<${ListingPhoto} listing=${listing({ id: 2 })} />`).container
      .innerHTML;

    expect(second).not.toBe(first);
  });

  it("dibuja más columnas de ventanas cuantas más habitaciones", () => {
    const small = render(html`<${ListingPhoto} listing=${listing({ rooms: 0 })} />`).container;
    const smallWindows = small.querySelectorAll("g > rect").length;
    cleanup();
    const big = render(html`<${ListingPhoto} listing=${listing({ rooms: 4 })} />`).container;
    const bigWindows = big.querySelectorAll("g > rect").length;

    expect(bigWindows).toBeGreaterThan(smallWindows);
  });
});
