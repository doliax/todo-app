import { z } from "zod";

export const createTagSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, "El nombre es obligatorio").max(50),
    color: z.string().trim().max(20).optional(),
  }),
});

export const tagIdSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
});
