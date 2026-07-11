import { h } from "preact";
import { useState } from "preact/hooks";
import htm from "htm";
import { ApiError } from "../api";
import { addReview, deleteReview, myReview, reviews, updateReview } from "../state/reviews";
import { refreshZoneData } from "../state/zones";
import { showToast } from "../toast";
import type { Review } from "../types";
import { RatingStars } from "./RatingStars";

const html = htm.bind(h);

function ReviewItem({ review }: { review: Review }) {
  const own = myReview.value?.id === review.id;
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(String(review.rating));
  const [comment, setComment] = useState(review.comment);
  const [submitting, setSubmitting] = useState(false);

  async function remove() {
    try {
      await deleteReview(review.id);
      await refreshZoneData();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo eliminar la opinión", "error");
    }
  }

  async function save(e: Event) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await updateReview(review.id, { rating: Number(rating), comment: comment.trim() });
      await refreshZoneData();
      setEditing(false);
      showToast("Opinión actualizada", "info");
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : "No se pudo actualizar la opinión", "error");
    } finally {
      setSubmitting(false);
    }
  }

  if (editing) {
    return html`<li class="review">
      <form class="review-form" aria-label="Editar mi opinión" onSubmit=${save}>
        <select
          aria-label="Nueva valoración"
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
          required
          maxlength="1000"
          aria-label="Nuevo comentario"
          value=${comment}
          onInput=${(e: InputEvent) => setComment((e.target as HTMLInputElement).value)}
        />
        <button type="submit" disabled=${submitting}>Guardar</button>
        <button type="button" class="secondary" onClick=${() => setEditing(false)}>Cancelar</button>
      </form>
    </li>`;
  }

  return html`
    <li class="review">
      <div class="review-header">
        <${RatingStars} rating=${review.rating} />
        <span class="review-author">${review.authorName}</span>
        <span class="review-date">${review.createdAt.slice(0, 10)}</span>
        ${own
          ? html`<button type="button" class="edit" aria-label="Editar mi opinión" onClick=${() => setEditing(true)}>
                Editar
              </button>
              <button type="button" class="delete" aria-label="Eliminar mi opinión" onClick=${() => void remove()}>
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
