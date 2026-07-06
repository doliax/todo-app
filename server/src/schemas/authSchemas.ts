import { z } from "zod";

export const registerSchema = z.object({
  body: z.object({
    email: z.string().trim().toLowerCase().email("Email inválido"),
    password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres").max(72),
    displayName: z.string().trim().min(1, "El nombre es obligatorio").max(80),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().toLowerCase().email("Email inválido"),
    password: z.string().min(1, "La contraseña es obligatoria"),
  }),
});
