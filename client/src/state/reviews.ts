import { computed, signal } from "@preact/signals";
import { api } from "../api";
import type { Review } from "../types";
import { currentUser } from "./auth";

/** Opiniones de la zona seleccionada. */
export const reviews = signal<Review[]>([]);

export const myReview = computed(
  () => reviews.value.find((r) => r.userId === currentUser.value?.id) ?? null,
);

export async function loadReviews(zoneId: number): Promise<void> {
  reviews.value = await api.zones.reviews(zoneId);
}

export async function addReview(zoneId: number, rating: number, comment: string): Promise<void> {
  const review = await api.reviews.create(zoneId, rating, comment);
  reviews.value = [review, ...reviews.value];
}

export async function updateReview(
  id: number,
  updates: Partial<Pick<Review, "rating" | "comment">>,
): Promise<void> {
  const review = await api.reviews.update(id, updates);
  reviews.value = reviews.value.map((current) => (current.id === id ? review : current));
}

export async function deleteReview(id: number): Promise<void> {
  await api.reviews.remove(id);
  reviews.value = reviews.value.filter((r) => r.id !== id);
}
