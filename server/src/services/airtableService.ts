import { env } from "../config/env.js";
import { AppError, NotFoundError } from "../errors/AppError.js";
import type { Task } from "../models/task.js";
import { projectRepository } from "../repositories/projectRepository.js";
import { taskRepository } from "../repositories/taskRepository.js";
import { logger } from "../utils/logger.js";

const AIRTABLE_API_URL = "https://api.airtable.com/v0";
// La API de Airtable acepta como máximo 10 registros por petición.
const BATCH_SIZE = 10;
const REQUEST_TIMEOUT_MS = 15_000;

export interface AirtableExportResult {
  exported: number;
}

function taskToFields(task: Task, projectName: string): Record<string, unknown> {
  return {
    "Task ID": `task-${task.id}`,
    Title: task.title,
    Completed: task.completed,
    Priority: task.priority,
    // null borra el campo en Airtable, así las tareas sin fecha quedan limpias
    // también al re-exportar (upsert).
    "Due date": task.dueDate,
    Tags: task.tags.map((tag) => tag.name).join(", "),
    Project: projectName,
    "Created at": task.createdAt,
  };
}

async function pushBatch(url: string, records: { fields: Record<string, unknown> }[]) {
  let res: Response;
  try {
    res = await fetch(url, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${env.AIRTABLE_TOKEN}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      body: JSON.stringify({
        performUpsert: { fieldsToMergeOn: ["Task ID"] },
        typecast: true,
        records,
      }),
    });
  } catch (err) {
    logger.warn({ err }, "Fallo de red o timeout al llamar a Airtable");
    throw new AppError("No se pudo conectar con Airtable", 502);
  }

  if (!res.ok) {
    // El cuerpo del error puede revelar la estructura de la base (tabla,
    // campos), así que se registra solo en el servidor: al cliente le llega
    // únicamente el código de estado.
    const detail = await res.text().catch(() => "");
    logger.warn({ status: res.status, detail: detail.slice(0, 500) }, "Airtable devolvió un error");
    throw new AppError(`Airtable respondió ${res.status}`, 502);
  }
}

export const airtableService = {
  isConfigured(): boolean {
    return Boolean(env.AIRTABLE_TOKEN && env.AIRTABLE_BASE_ID);
  },

  async exportProject(projectId: number, userId: number): Promise<AirtableExportResult> {
    if (!this.isConfigured()) {
      throw new AppError(
        "La integración con Airtable no está configurada (define AIRTABLE_TOKEN y AIRTABLE_BASE_ID)",
        503,
      );
    }

    const project = projectRepository.findById(projectId);
    if (!project || project.userId !== userId) throw new NotFoundError("Proyecto");

    const tasks = taskRepository.findAllByProject(projectId);
    const url = `${AIRTABLE_API_URL}/${env.AIRTABLE_BASE_ID}/${encodeURIComponent(env.AIRTABLE_TABLE)}`;

    let exported = 0;
    for (let i = 0; i < tasks.length; i += BATCH_SIZE) {
      const batch = tasks.slice(i, i + BATCH_SIZE);
      try {
        await pushBatch(
          url,
          batch.map((task) => ({ fields: taskToFields(task, project.name) })),
        );
      } catch (err) {
        // Los lotes anteriores ya quedaron upserteados en Airtable: si el
        // fallo llega a mitad, el usuario debe saber que fue parcial.
        if (err instanceof AppError && exported > 0) {
          throw new AppError(
            `${err.message} — exportación incompleta: se exportaron ${exported} de ${tasks.length} tareas`,
            err.statusCode,
          );
        }
        throw err;
      }
      exported += batch.length;
    }

    return { exported };
  },
};
