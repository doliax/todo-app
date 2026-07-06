import { h } from "preact";
import htm from "htm";
import { cleanup, fireEvent, render, screen } from "@testing-library/preact";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { filter } from "../state/tasks";
import { FilterTabs } from "./FilterTabs";

const html = htm.bind(h);

describe("FilterTabs", () => {
  beforeEach(() => {
    filter.value = "all";
  });

  afterEach(() => {
    cleanup();
  });

  it("marca 'Todas' como filtro activo por defecto", () => {
    render(html`<${FilterTabs} />`);
    expect(screen.getByRole("tab", { name: "Todas" })).toHaveAttribute("aria-selected", "true");
  });

  it("cambia el filtro activo al hacer click", () => {
    render(html`<${FilterTabs} />`);
    fireEvent.click(screen.getByRole("tab", { name: "Activas" }));
    expect(filter.value).toBe("active");
  });
});
