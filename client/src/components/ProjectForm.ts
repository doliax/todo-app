import { h } from "preact";
import { useState } from "preact/hooks";
import htm from "htm";
import { ApiError } from "../api";
import { createProject } from "../state/projects";
import { showToast } from "../toast";

const html = htm.bind(h);

export function ProjectForm() {
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: Event) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setSubmitting(true);
    try {
      await createProject(trimmed);
      setName("");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo crear el proyecto", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return html`
    <form class="project-form" aria-label="Nuevo proyecto" onSubmit=${handleSubmit}>
      <input
        type="text"
        placeholder="Nuevo proyecto"
        maxlength="100"
        aria-label="Nombre del nuevo proyecto"
        value=${name}
        onInput=${(e: InputEvent) => setName((e.target as HTMLInputElement).value)}
      />
      <button type="submit" disabled=${submitting} aria-label="Añadir proyecto">+</button>
    </form>
  `;
}
