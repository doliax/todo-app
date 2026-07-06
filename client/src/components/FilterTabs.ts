import { h } from "preact";
import htm from "htm";
import { filter as filterSignal } from "../state/tasks";
import type { Filter } from "../types";

const html = htm.bind(h);

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "active", label: "Activas" },
  { value: "completed", label: "Completadas" },
];

export function FilterTabs() {
  return html`
    <nav class="filters" role="tablist" aria-label="Filtrar tareas">
      ${FILTERS.map(
        (f) => html`
          <button
            class="filter ${filterSignal.value === f.value ? "active" : ""}"
            role="tab"
            aria-selected=${String(filterSignal.value === f.value)}
            onClick=${() => (filterSignal.value = f.value)}
          >
            ${f.label}
          </button>
        `,
      )}
    </nav>
  `;
}
