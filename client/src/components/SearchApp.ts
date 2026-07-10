import { h } from "preact";
import { useState } from "preact/hooks";
import htm from "htm";
import { currentUser, logout } from "../state/auth";
import { selectedZone } from "../state/zones";
import { FilterBar } from "./FilterBar";
import { FontSelect } from "./FontSelect";
import { ListingDetailPanel } from "./ListingDetailPanel";
import { ListingForm } from "./ListingForm";
import { ListingList } from "./ListingList";
import { ThemeToggle } from "./ThemeToggle";
import { ZonePanel } from "./ZonePanel";

const html = htm.bind(h);

export function SearchApp() {
  const [publishing, setPublishing] = useState(false);

  return html`
    <main class="app">
      <header class="app-header">
        <h1 id="main-heading">
          ${selectedZone.value ? `Pisos en ${selectedZone.value.name}` : "Pisos en València"}
        </h1>
        <div class="header-controls">
          <span class="user-name">${currentUser.value?.displayName}</span>
          <${FontSelect} />
          <${ThemeToggle} />
          <button
            id="logout-button"
            type="button"
            onClick=${() => void logout()}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
          >
            ⏻
          </button>
        </div>
      </header>

      <${ZonePanel} />

      <div class="listing-toolbar">
        <${FilterBar} />
        <button
          id="toggle-publish"
          type="button"
          class=${publishing ? "secondary" : ""}
          onClick=${() => setPublishing(!publishing)}
        >
          ${publishing ? "Cancelar" : "Publicar piso"}
        </button>
      </div>

      ${publishing ? html`<${ListingForm} onPublished=${() => setPublishing(false)} />` : null}

      <${ListingList} />
      <${ListingDetailPanel} />
    </main>
  `;
}
