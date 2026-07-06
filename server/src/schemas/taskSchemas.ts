import { z } from "zod";

const priorityEnum = z.enum(["low", "medium", "high", "urgent"]);
const dueDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha inválida (YYYY-MM-DD)")
  .nullable();
const tagNamesSchema = z.array(z.string().trim().min(1).max(50)).max(20);

export const createTaskSchema = z.object({
  body: z.object({
    projectId: z.coerce.number().int().positive(),
    title: z.string().trim().min(1, "El título es obligatorio").max(200),
    priority: priorityEnum.optional(),
    dueDate: dueDateSchema.optional(),
    tagNames: tagNamesSchema.optional(),
  }),
});

export const updateTaskSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z
    .object({
      title: z.string().trim().min(1).max(200).optional(),
      completed: z.boolean().optional(),
      priority: priorityEnum.optional(),
      dueDate: dueDateSchema.optional(),
      tagNames: tagNamesSchema.optional(),
    })
    .refine(
      (data) =>
        data.title !== undefined ||
        data.completed !== undefined ||
        data.priority !== undefined ||
        data.dueDate !== undefined ||
        data.tagNames !== undefined,
      { message: "Debe indicar al menos un campo para actualizar" },
    ),
});

export const taskIdSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
});

export const listTasksQuerySchema = z.object({
  query: z.object({
    projectId: z.coerce.number().int().positive(),
    q: z.string().trim().min(1).max(200).optional(),
    completed: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional(),
    priority: priorityEnum.optional(),
    tag: z.string().trim().min(1).max(50).optional(),
    sort: z.enum(["createdAt", "dueDate", "priority", "title"]).optional(),
    order: z.enum(["asc", "desc"]).optional(),
  }),
});
