import { h } from "preact";
import htm from "htm";
import { currentUser, logout } from "../state/auth";
import { currentProject } from "../state/projects";
import { AirtableSyncButton } from "./AirtableSyncButton";
import { FilterTabs } from "./FilterTabs";
import { FontSelect } from "./FontSelect";
import { SearchSortBar } from "./SearchSortBar";
import { TaskDetailPanel } from "./TaskDetailPanel";
import { TaskForm } from "./TaskForm";
import { TaskList } from "./TaskList";
import { ThemeToggle } from "./ThemeToggle";

const html = htm.bind(h);

export function TaskApp() {
  return html`
    <main class="app">
      <header class="app-header">
        <h1 id="main-heading">${currentProject.value?.name ?? "Mis tareas"}</h1>
        <div class="header-controls">
          <span class="user-name">${currentUser.value?.displayName}</span>
          <${AirtableSyncButton} />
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

      <${TaskForm} />
      <${FilterTabs} />
      <${SearchSortBar} />
      <${TaskList} />
      <${TaskDetailPanel} />
    </main>
  `;
}
