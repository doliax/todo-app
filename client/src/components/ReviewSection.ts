import { h } from "preact";
import { useState } from "preact/hooks";
import htm from "htm";
import { ApiError } from "../api";
import { addReview, deleteReview, myReview, reviews } from "../state/reviews";
import { refreshZoneData } from "../state/zones";
import { showToast } from "../toast";
import type { Review } from "../types";
import { RatingStars } from "./RatingStars";

const html = htm.bind(h);

function ReviewItem({ review }: { review: Review }) {
  const own = myReview.value?.id === review.id;

  async function remove() {
    try {
      await deleteReview(review.id);
      await refreshZoneData();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo eliminar la opinión", "error");
    }
  }

  return html`
    <li class="review">
      <div class="review-header">
        <${RatingStars} rating=${review.rating} />
        <span class="review-author">${review.authorName}</span>
        <span class="review-date">${review.createdAt.slice(0, 10)}</span>
        ${own
          ? html`<button
              type="button"
              class="delete"
              aria-label="Eliminar mi opinión"
              onClick=${() => void remove()}
            >
              ✕
            </button>`
          : null}
      </div>
      <p class="review-comment">${review.comment}</p>
    </li>
  `;
}

function ReviewForm({ zoneId }: { zoneId: number }) {
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: Event) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await addReview(zoneId, Number(rating), comment.trim());
      setComment("");
      await refreshZoneData();
      showToast("Opinión publicada", "info");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo publicar la opinión", "error");
    } finally {
      setSubmitting(false);
    }
  }

  return html`
    <form class="review-form" aria-label="Opinar sobre la zona" onSubmit=${handleSubmit}>
      <select
        id="review-rating"
        aria-label="Valoración"
        value=${rating}
        onChange=${(e: Event) => setRating((e.target as HTMLSelectElement).value)}
      >
        <option value="5">★★★★★</option>
        <option value="4">★★★★☆</option>
        <option value="3">★★★☆☆</option>
        <option value="2">★★☆☆☆</option>
        <option value="1">★☆☆☆☆</option>
      </select>
      <input
        id="review-comment"
        required
        maxlength="1000"
        placeholder="¿Cómo se vive en esta zona?"
        value=${comment}
        onInput=${(e: InputEvent) => setComment((e.target as HTMLInputElement).value)}
      />
      <button type="submit" disabled=${submitting}>Opinar</button>
    </form>
  `;
}

export function ReviewSection({ zoneId }: { zoneId: number }) {
  return html`
    <div class="review-section">
      <h3 class="review-section-title">Opiniones de la gente</h3>
      ${myReview.value === null ? html`<${ReviewForm} zoneId=${zoneId} />` : null}
      ${reviews.value.length === 0
        ? html`<p class="empty-state empty-state-small">
            Nadie ha opinado todavía sobre esta zona. Sé la primera persona.
          </p>`
        : html`<ul class="review-list">
            ${reviews.value.map((review) => html`<${ReviewItem} key=${review.id} review=${review} />`)}
          </ul>`}
    </div>
  `;
}
