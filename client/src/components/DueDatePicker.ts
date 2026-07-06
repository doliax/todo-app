import { h } from "preact";
import htm from "htm";

const html = htm.bind(h);

interface Props {
  value: string | null;
  onChange: (value: string | null) => void;
}

export function DueDatePicker({ value, onChange }: Props) {
  return html`
    <div class="due-date-picker">
      <input
        id="detail-due-date"
        type="date"
        value=${value ?? ""}
        onChange=${(e: Event) => {
          const next = (e.target as HTMLInputElement).value;
          onChange(next || null);
        }}
      />
      ${value
        ? html`<button type="button" class="link-button" onClick=${() => onChange(null)}>
            Quitar fecha
          </button>`
        : null}
    </div>
  `;
}
