import { h } from "preact";
import { useEffect, useRef } from "preact/hooks";
import htm from "htm";
import { initFont } from "../font";

const html = htm.bind(h);

export function FontSelect() {
  const ref = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    if (ref.current) initFont(ref.current);
  }, []);

  return html`
    <div>
      <label class="visually-hidden" for="font-select">Tipo de letra</label>
      <select
        ref=${ref}
        id="font-select"
        aria-label="Cambiar tipo de letra"
        title="Cambiar tipo de letra"
      >
        <option value="sans">Sans</option>
        <option value="serif">Serif</option>
        <option value="mono">Mono</option>
      </select>
    </div>
  `;
}
