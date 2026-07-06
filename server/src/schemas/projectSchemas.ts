import { z } from "zod";

export const createProjectSchema = z.object({
  body: z.object({
    name: z.string().trim().min(1, "El nombre es obligatorio").max(100),
    color: z.string().trim().max(20).optional(),
  }),
});

export const updateProjectSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z
    .object({
      name: z.string().trim().min(1).max(100).optional(),
      color: z.string().trim().max(20).nullable().optional(),
    })
    .refine((data) => data.name !== undefined || data.color !== undefined, {
      message: "Debe indicar al menos un campo para actualizar",
    }),
});

export const projectIdSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
});
