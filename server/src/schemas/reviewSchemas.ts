import { z } from "zod";

const rating = z.number().int().min(1).max(5);
const comment = z.string().trim().min(1, "El comentario es obligatorio").max(1000);

export const createReviewSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    rating,
    comment,
  }),
});

export const updateReviewSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z
    .object({
      rating: rating.optional(),
      comment: comment.optional(),
    })
    .refine((data) => data.rating !== undefined || data.comment !== undefined, {
      message: "Debe indicar al menos un campo para actualizar",
    }),
});

export const reviewIdSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
});
