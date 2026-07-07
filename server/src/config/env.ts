import "dotenv/config";
import { z } from "zod";

const DEV_ONLY_COOKIE_SECRET = "dev-only-insecure-secret-change-me-32c";

const envSchema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    PORT: z.coerce.number().int().positive().default(3000),
    DB_PATH: z.string().default("data/tasks.db"),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
    RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
    RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
    CORS_ORIGIN: z.string().default("*"),
    COOKIE_SECRET: z.string().min(16).default(DEV_ONLY_COOKIE_SECRET),
    SESSION_TTL_MS: z.coerce
      .number()
      .int()
      .positive()
      .default(7 * 24 * 60 * 60 * 1000),
    // Integración opcional con Airtable: si TOKEN y BASE_ID están presentes,
    // se habilita la exportación de proyectos (POST /api/integrations/airtable/...).
    AIRTABLE_TOKEN: z.string().min(1).optional(),
    AIRTABLE_BASE_ID: z.string().min(1).optional(),
    AIRTABLE_TABLE: z.string().min(1).default("Tasks"),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV !== "production") return;

    // The API always sends cookies with `credentials: true` (see app.ts), and
    // per the CORS spec a wildcard origin can't be combined with credentials
    // — browsers silently block every cross-origin authenticated request.
    // Same-origin deployments (client + API on one server) never hit this,
    // so it's only enforced in production rather than blocking local dev.
    if (data.CORS_ORIGIN === "*") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["CORS_ORIGIN"],
        message:
          "CORS_ORIGIN no puede ser '*' en producción: es incompatible con las cookies de sesión (credentials). Especifica un origen concreto.",
      });
    }

    if (data.COOKIE_SECRET === DEV_ONLY_COOKIE_SECRET) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["COOKIE_SECRET"],
        message:
          "COOKIE_SECRET usa el valor de desarrollo por defecto. Debe sobrescribirse en producción o las cookies de sesión podrían falsificarse.",
      });
    }
  });

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  // El logger depende de `env`, así que aún no existe; usamos console como último recurso.
  // eslint-disable-next-line no-console
  console.error("Configuración de entorno inválida:", parsed.error.flatten().fieldErrors);
  throw new Error("Variables de entorno inválidas");
}

export const env = parsed.data;
export type Env = typeof env;
