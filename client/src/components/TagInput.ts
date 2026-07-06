import { h } from "preact";
import { useEffect, useState } from "preact/hooks";
import htm from "htm";
import { ApiError, api } from "../api";
import { upsertTask } from "../state/tasks";
import { showToast } from "../toast";
import type { Task } from "../types";

const html = htm.bind(h);

interface Props {
  task: Task;
}

export function TagInput({ task }: Props) {
  const [draft, setDraft] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);

  useEffect(() => {
    api.tags
      .list()
      .then((tags) => setSuggestions(tags.map((t) => t.name)))
      .catch(() => {
        // Suggestions are a nice-to-have; a failed fetch shouldn't block tagging.
      });
  }, []);

  async function applyTagNames(names: string[]) {
    try {
      const updated = await api.tasks.update(task.id, { tagNames: names });
      upsertTask(updated);
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : "No se pudieron actualizar las etiquetas",
        "error",
      );
    }
  }

  async function handleAdd(e: Event) {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || task.tags.some((t) => t.name === trimmed)) return;
    await applyTagNames([...task.tags.map((t) => t.name), trimmed]);
    setDraft("");
  }

  async function handleRemove(name: string) {
    await applyTagNames(task.tags.map((t) => t.name).filter((n) => n !== name));
  }

  return html`
    <div class="tag-input">
      <div class="tag-chips">
        ${task.tags.map(
          (tag) => html`
            <span class="tag-chip" key=${tag.id}>
              ${tag.name}
              <button
                type="button"
                aria-label="Quitar etiqueta ${tag.name}"
                onClick=${() => void handleRemove(tag.name)}
              >
                ✕
              </button>
            </span>
          `,
        )}
      </div>
      <form class="tag-form" aria-label="Añadir etiqueta" onSubmit=${handleAdd}>
        <input
          type="text"
          list="tag-suggestions"
          placeholder="Añadir etiqueta"
          maxlength="50"
          aria-label="Nombre de la etiqueta"
          value=${draft}
          onInput=${(e: InputEvent) => setDraft((e.target as HTMLInputElement).value)}
        />
        <datalist id="tag-suggestions">
          ${suggestions.map((name) => html`<option value=${name}></option>`)}
        </datalist>
        <button type="submit">+</button>
      </form>
    </div>
  `;
}
