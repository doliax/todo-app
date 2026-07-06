import { h } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import htm from "htm";
import { api } from "../api";
import {
  loadTasks,
  priorityFilter,
  searchQuery,
  sortBy,
  sortOrder,
  tagFilter,
} from "../state/tasks";

const html = htm.bind(h);

export function SearchSortBar() {
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [tagOptions, setTagOptions] = useState<string[]>([]);

  useEffect(() => {
    api.tags
      .list()
      .then((tags) => setTagOptions(tags.map((t) => t.name)))
      .catch(() => {
        // Tag filter options are a nice-to-have; failing silently keeps the bar usable.
      });
  }, []);

  function handleSearchInput(e: InputEvent) {
    searchQuery.value = (e.target as HTMLInputElement).value;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => void loadTasks(), 300);
  }

  return html`
    <div class="search-sort-bar">
      <input
        type="search"
        placeholder="Buscar tareas…"
        aria-label="Buscar tareas"
        value=${searchQuery.value}
        onInput=${handleSearchInput}
      />
      <select
        aria-label="Filtrar por prioridad"
        value=${priorityFilter.value}
        onChange=${(e: Event) => {
          priorityFilter.value = (e.target as HTMLSelectElement).value as typeof priorityFilter.value;
          void loadTasks();
        }}
      >
        <option value="">Cualquier prioridad</option>
        <option value="low">Baja</option>
        <option value="medium">Media</option>
        <option value="high">Alta</option>
        <option value="urgent">Urgente</option>
      </select>
      ${tagOptions.length > 0
        ? html`<select
            aria-label="Filtrar por etiqueta"
            value=${tagFilter.value}
            onChange=${(e: Event) => {
              tagFilter.value = (e.target as HTMLSelectElement).value;
              void loadTasks();
            }}
          >
            <option value="">Cualquier etiqueta</option>
            ${tagOptions.map((name) => html`<option value=${name}>${name}</option>`)}
          </select>`
        : null}
      <select
        aria-label="Ordenar por"
        value=${sortBy.value}
        onChange=${(e: Event) => {
          sortBy.value = (e.target as HTMLSelectElement).value as typeof sortBy.value;
          void loadTasks();
        }}
      >
        <option value="createdAt">Fecha de creación</option>
        <option value="dueDate">Fecha límite</option>
        <option value="priority">Prioridad</option>
        <option value="title">Título</option>
      </select>
      <button
        type="button"
        class="sort-order-toggle"
        aria-label=${sortOrder.value === "asc" ? "Orden ascendente" : "Orden descendente"}
        onClick=${() => {
          sortOrder.value = sortOrder.value === "asc" ? "desc" : "asc";
          void loadTasks();
        }}
      >
        ${sortOrder.value === "asc" ? "↑" : "↓"}
      </button>
    </div>
  `;
}
