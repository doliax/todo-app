import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import express, { type Express } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import swaggerUi from "swagger-ui-express";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { loadOpenApiDocument } from "./openapi/index.js";
import { healthRoutes } from "./routes/healthRoutes.js";
import { taskRoutes } from "./routes/taskRoutes.js";
import { logger } from "./utils/logger.js";

const currentDir = dirname(fileURLToPath(import.meta.url));
const publicDir = join(currentDir, "..", "public");

export function createApp(): Express {
  const app = express();

  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN }));
  app.use(express.json());
  app.use(pinoHttp({ logger, autoLogging: env.NODE_ENV !== "test" }));
  app.use(
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      limit: env.RATE_LIMIT_MAX,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  );

  app.use("/health", healthRoutes);
  app.use("/api/tasks", taskRoutes);
  app.use("/docs", swaggerUi.serve, swaggerUi.setup(loadOpenApiDocument()));
  app.use(express.static(publicDir));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
