import { z } from "zod";

export const airtableExportSchema = z.object({
  params: z.object({
    projectId: z.coerce.number().int().positive(),
  }),
});
