import { h } from "preact";
import htm from "htm";
import { ProjectForm } from "./ProjectForm";
import { ProjectList } from "./ProjectList";

const html = htm.bind(h);

export function Sidebar() {
  return html`
    <aside class="sidebar" aria-label="Proyectos">
      <h2 class="sidebar-title">Proyectos</h2>
      <${ProjectList} />
      <${ProjectForm} />
    </aside>
  `;
}
