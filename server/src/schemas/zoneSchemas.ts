import { z } from "zod";

export const zoneIdSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
});
