import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DB_PATH: z.string().default("data/tasks.db"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(100),
  CORS_ORIGIN: z.string().default("*"),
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
