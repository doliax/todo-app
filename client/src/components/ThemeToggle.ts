import { h } from "preact";
import { useEffect, useRef } from "preact/hooks";
import htm from "htm";
import { initTheme } from "../theme";

const html = htm.bind(h);

export function ThemeToggle() {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (ref.current) initTheme(ref.current);
  }, []);

  return html`
    <button
      ref=${ref}
      id="theme-toggle"
      type="button"
      aria-label="Cambiar tema claro/oscuro"
      title="Cambiar tema"
    >
      <span aria-hidden="true">🌙</span>
    </button>
  `;
}
