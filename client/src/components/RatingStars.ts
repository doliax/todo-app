import { h } from "preact";
import htm from "htm";

const html = htm.bind(h);

/** Valoración 1-5 como estrellas, con el número accesible para lectores. */
export function RatingStars({ rating }: { rating: number }) {
  const rounded = Math.round(rating);
  const stars = "★".repeat(rounded) + "☆".repeat(5 - rounded);
  return html`
    <span class="rating-stars" role="img" aria-label="${rating} de 5">${stars}</span>
  `;
}
