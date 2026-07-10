import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import htm from "htm";
import { ApiError } from "../api";
import { loadListings } from "../state/listings";
import { loadZones } from "../state/zones";
import { showToast } from "../toast";
import { Sidebar } from "./Sidebar";
import { SearchApp } from "./SearchApp";

const html = htm.bind(h);

export function Dashboard() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        await loadZones();
        await loadListings();
      } catch (err) {
        showToast(
          err instanceof ApiError ? err.message : "No se pudo cargar la aplicación",
          "error",
        );
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return html`
    <div class="app-shell">
      <${Sidebar} />
      <div class="main-content">
        ${loading ? html`<p class="loading">Cargando…</p>` : html`<${SearchApp} />`}
      </div>
    </div>
  `;
}
