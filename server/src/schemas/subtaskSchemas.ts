import { z } from "zod";

export const listSubtasksSchema = z.object({
  params: z.object({
    taskId: z.coerce.number().int().positive(),
  }),
});

export const createSubtaskSchema = z.object({
  params: z.object({
    taskId: z.coerce.number().int().positive(),
  }),
  body: z.object({
    title: z.string().trim().min(1, "El título es obligatorio").max(200),
  }),
});

export const updateSubtaskSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z
    .object({
      title: z.string().trim().min(1).max(200).optional(),
      completed: z.boolean().optional(),
    })
    .refine((data) => data.title !== undefined || data.completed !== undefined, {
      message: "Debe indicar al menos un campo para actualizar",
    }),
});

export const subtaskIdSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
});
