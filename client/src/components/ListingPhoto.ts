import { h } from "preact";
import htm from "htm";
import type { Listing } from "../types";

const html = htm.bind(h);

// PRNG determinista (mulberry32): la "foto" de un anuncio es estable entre
// renders y sesiones — misma id, misma ilustración.
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Palette {
  sky0: string;
  sky1: string;
  facade: string;
  trim: string;
  window: string;
  lit: string;
  awning: string;
  back: string;
}

const PALETTES: Palette[] = [
  // Atardecer terracota
  { sky0: "#ffd9a0", sky1: "#ffb4a2", facade: "#e07a5f", trim: "#b85c44", window: "#33415c", lit: "#ffd166", awning: "#3d5a80", back: "#c98a7d" },
  // Mediodía mediterráneo
  { sky0: "#cdeafe", sky1: "#eaf6ff", facade: "#f4d58d", trim: "#d9b36c", window: "#2b3a55", lit: "#ffe08a", awning: "#ee6c4d", back: "#a8c6dd" },
  // Rosa Cabanyal
  { sky0: "#d7f0fa", sky1: "#f7fbff", facade: "#ef9a9a", trim: "#d97b7b", window: "#37474f", lit: "#fff59d", awning: "#26a69a", back: "#b7d9e8" },
  // Ocre de casco antiguo
  { sky0: "#ffe8c2", sky1: "#fff5e1", facade: "#cf9955", trim: "#a87839", window: "#3a3f58", lit: "#ffd166", awning: "#588157", back: "#d9b98c" },
  // Verde menta
  { sky0: "#d8f3dc", sky1: "#f0fff4", facade: "#9ec1a3", trim: "#7ca384", window: "#344e41", lit: "#ffe066", awning: "#d68c45", back: "#cbe4d0" },
  // Azul junto al mar
  { sky0: "#ffe5d9", sky1: "#ffd7ba", facade: "#6d9dc5", trim: "#52799c", window: "#22333b", lit: "#ffd166", awning: "#f2cc8f", back: "#e3b5a4" },
];

interface WindowSpec {
  x: number;
  y: number;
  lit: boolean;
  awning: boolean;
}

/**
 * "Foto" inventada del anuncio: una fachada mediterránea generada como SVG a
 * partir de sus datos (columnas de ventanas según habitaciones, altura según
 * planta, paleta según id). Inline y determinista: sin imágenes externas, así
 * que la CSP de helmet (img-src 'self') no necesita relajarse.
 */
export function ListingPhoto({ listing }: { listing: Listing }) {
  const rng = mulberry32(listing.id * 2654435761 + listing.zoneId * 97);
  const p = PALETTES[Math.floor(rng() * PALETTES.length)]!;

  const cols = Math.min(2 + Math.max(listing.rooms, 0), 5);
  const rows = listing.floor !== null && listing.floor >= 4 ? 4 : 3;
  const winW = 44;
  const winH = rows === 4 ? 34 : 40;
  const facadeTop = 92;
  const gapX = (352 - cols * winW) / (cols + 1);
  const rowGap = rows === 4 ? 46 : 58;

  const windows: WindowSpec[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = 24 + gapX * (c + 1) + winW * c;
      const y = facadeTop + 22 + r * rowGap;
      // La última fila deja hueco libre para el portal.
      if (r === rows - 1 && x + winW > 172 && x < 228) continue;
      windows.push({ x, y, lit: rng() < 0.25, awning: rng() < 0.4 });
    }
  }

  const sunX = 60 + rng() * 280;
  const backX = rng() < 0.5 ? 8 : 260;
  const palmX = rng() < 0.5 ? 44 : 356;
  // Los <linearGradient> comparten documento: la id debe ser única por anuncio.
  const gradId = `cielo-${listing.id}-${listing.zoneId}`;

  return html`
    <div class="listing-photo" aria-hidden="true">
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="presentation">
        <defs>
          <linearGradient id=${gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color=${p.sky0} />
            <stop offset="1" stop-color=${p.sky1} />
          </linearGradient>
        </defs>
        <rect width="400" height="300" fill=${`url(#${gradId})`} />
        <circle cx=${sunX} cy="48" r="19" fill="#fffdf2" opacity="0.9" />
        <rect x=${backX} y="58" width="132" height="242" fill=${p.back} opacity="0.55" rx="3" />
        <rect x="16" y=${facadeTop - 12} width="368" height="14" fill=${p.trim} rx="3" />
        <rect x="24" y=${facadeTop} width="352" height=${300 - facadeTop} fill=${p.facade} />
        ${windows.map(
          (w) => html`
            <g key=${`${w.x}-${w.y}`}>
              <rect
                x=${w.x - 3}
                y=${w.y - 3}
                width=${winW + 6}
                height=${winH + 6}
                fill="#ffffff"
                opacity="0.85"
                rx="2"
              />
              <rect x=${w.x} y=${w.y} width=${winW} height=${winH} fill=${w.lit ? p.lit : p.window} rx="1" />
              <line
                x1=${w.x + winW / 2}
                y1=${w.y}
                x2=${w.x + winW / 2}
                y2=${w.y + winH}
                stroke="#ffffff"
                stroke-opacity="0.7"
                stroke-width="2"
              />
              ${w.awning
                ? html`<rect x=${w.x - 5} y=${w.y - 7} width=${winW + 10} height="9" fill=${p.awning} rx="4" />`
                : null}
            </g>
          `,
        )}
        <rect x="180" y="242" width="40" height="58" fill=${p.window} rx="4" />
        <rect x="186" y="250" width="28" height="20" fill="#ffffff" opacity="0.25" rx="2" />
        <path
          d=${`M ${palmX} 300 Q ${palmX + 7} 252 ${palmX} 216`}
          stroke="#7f5539"
          stroke-width="7"
          fill="none"
          stroke-linecap="round"
        />
        <g stroke="#2d6a4f" stroke-width="5" fill="none" stroke-linecap="round">
          <path d=${`M ${palmX} 216 q -22 -10 -36 2`} />
          <path d=${`M ${palmX} 216 q 22 -10 36 2`} />
          <path d=${`M ${palmX} 216 q -14 -22 -32 -20`} />
          <path d=${`M ${palmX} 216 q 14 -22 32 -20`} />
          <path d=${`M ${palmX} 216 q 2 -24 8 -28`} />
        </g>
      </svg>
    </div>
  `;
}
