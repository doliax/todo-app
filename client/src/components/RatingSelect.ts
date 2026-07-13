import { h } from "preact";
import htm from "htm";

const html = htm.bind(h);

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  id?: string;
}

/** Selector de valoración 1-5 dibujado con estrellas. */
export function RatingSelect({ label, value, onChange, id }: Props) {
  return html`
    <select
      id=${id}
      aria-label=${label}
      value=${value}
      onChange=${(e: Event) => onChange((e.target as HTMLSelectElement).value)}
    >
      <option value="5">★★★★★</option>
      <option value="4">★★★★☆</option>
      <option value="3">★★★☆☆</option>
      <option value="2">★★☆☆☆</option>
      <option value="1">★☆☆☆☆</option>
    </select>
  `;
}
