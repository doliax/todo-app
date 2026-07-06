import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { closeDb, getDb } from "./db/index.js";
import { sessionRepository } from "./repositories/sessionRepository.js";
import { logger } from "./utils/logger.js";

getDb();
const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(`Servidor escuchando en http://localhost:${env.PORT}`);
  logger.info(`Documentación disponible en http://localhost:${env.PORT}/docs`);
});

const sessionCleanupInterval = setInterval(
  () => sessionRepository.deleteExpired(),
  60 * 60 * 1000,
);
sessionCleanupInterval.unref();

function shutdown(signal: string): void {
  logger.info(`Señal ${signal} recibida, cerrando servidor...`);
  clearInterval(sessionCleanupInterval);
  server.close(() => {
    closeDb();
    logger.info("Servidor cerrado correctamente");
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
