import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppError, NotFoundError } from "../../src/errors/AppError.js";
import type { Task } from "../../src/models/task.js";
import { projectRepository } from "../../src/repositories/projectRepository.js";
import { taskRepository } from "../../src/repositories/taskRepository.js";
import { airtableService } from "../../src/services/airtableService.js";
import { resetAirtableEnv, stubAirtableEnv } from "../helpers/airtableEnv.js";

vi.mock("../../src/repositories/taskRepository.js", () => ({
  taskRepository: {
    findAllByProject: vi.fn(),
  },
}));

vi.mock("../../src/repositories/projectRepository.js", () => ({
  projectRepository: {
    findById: vi.fn(),
  },
}));

const mockedProject = {
  id: 10,
  userId: 1,
  name: "Inbox",
  color: null,
  isDefault: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function makeTask(id: number, overrides: Partial<Task> = {}): Task {
  return {
    id,
    projectId: 10,
    title: `Tarea ${id}`,
    completed: false,
    priority: "medium",
    dueDate: null,
    tags: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

const okResponse = { ok: true, status: 200, text: () => Promise.resolve("") } as Response;

type FetchArgs = Parameters<typeof fetch>;

describe("airtableService", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", fetchMock);
    stubAirtableEnv();
    vi.mocked(projectRepository.findById).mockReturnValue(mockedProject);
    vi.mocked(taskRepository.findAllByProject).mockReturnValue([]);
    fetchMock.mockResolvedValue(okResponse);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    resetAirtableEnv();
  });

  it("no está configurado sin token o base id", () => {
    stubAirtableEnv({ AIRTABLE_TOKEN: undefined });
    expect(airtableService.isConfigured()).toBe(false);
  });

  it("lanza 503 si se exporta sin configurar", async () => {
    stubAirtableEnv({ AIRTABLE_BASE_ID: undefined });
    await expect(airtableService.exportProject(10, 1)).rejects.toMatchObject({ statusCode: 503 });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("lanza 404 si el proyecto pertenece a otro usuario", async () => {
    await expect(airtableService.exportProject(10, 99)).rejects.toBeInstanceOf(NotFoundError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("hace upsert de las tareas con los campos esperados", async () => {
    const task = makeTask(1, {
      completed: true,
      dueDate: "2026-07-10",
      tags: [
        { id: 1, userId: 1, name: "casa", color: null },
        { id: 2, userId: 1, name: "urgente", color: null },
      ],
    });
    vi.mocked(taskRepository.findAllByProject).mockReturnValue([task]);

    const result = await airtableService.exportProject(10, 1);

    expect(result).toEqual({ exported: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as FetchArgs;
    expect(url).toBe("https://api.airtable.com/v0/appTestBase/Tasks");
    expect(init?.method).toBe("PATCH");
    expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer pat-test-token");

    const body = JSON.parse(init?.body as string);
    expect(body.performUpsert).toEqual({ fieldsToMergeOn: ["Task ID"] });
    expect(body.records).toEqual([
      {
        fields: {
          "Task ID": "task-1",
          Title: "Tarea 1",
          Completed: true,
          Priority: "medium",
          "Due date": "2026-07-10",
          Tags: "casa, urgente",
          Project: "Inbox",
          "Created at": "2026-01-01T00:00:00.000Z",
        },
      },
    ]);
  });

  it("trocea la exportación en lotes de 10 registros", async () => {
    const tasks = Array.from({ length: 23 }, (_, i) => makeTask(i + 1));
    vi.mocked(taskRepository.findAllByProject).mockReturnValue(tasks);

    const result = await airtableService.exportProject(10, 1);

    expect(result).toEqual({ exported: 23 });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const sizes = fetchMock.mock.calls.map(
      (call) => JSON.parse((call as FetchArgs)[1]?.body as string).records.length,
    );
    expect(sizes).toEqual([10, 10, 3]);
  });

  it("traduce un error HTTP de Airtable a un 502 sin filtrar el detalle", async () => {
    vi.mocked(taskRepository.findAllByProject).mockReturnValue([makeTask(1)]);
    fetchMock.mockResolvedValue({
      ok: false,
      status: 422,
      text: () => Promise.resolve('{"error":"INVALID_REQUEST"}'),
    } as Response);

    const error = await airtableService.exportProject(10, 1).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).statusCode).toBe(502);
    expect((error as AppError).message).toContain("422");
    // El cuerpo de la respuesta de Airtable revela estructura de la base:
    // se registra en el log del servidor pero no viaja al cliente.
    expect((error as AppError).message).not.toContain("INVALID_REQUEST");
  });

  it("avisa de la exportación parcial si un lote intermedio falla", async () => {
    const tasks = Array.from({ length: 23 }, (_, i) => makeTask(i + 1));
    vi.mocked(taskRepository.findAllByProject).mockReturnValue(tasks);
    fetchMock
      .mockResolvedValueOnce(okResponse)
      .mockResolvedValueOnce({
        ok: false,
        status: 500,
        text: () => Promise.resolve(""),
      } as Response);

    const error = await airtableService.exportProject(10, 1).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).message).toContain("10 de 23");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("traduce un fallo de red a un 502", async () => {
    vi.mocked(taskRepository.findAllByProject).mockReturnValue([makeTask(1)]);
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    const error = await airtableService.exportProject(10, 1).catch((err: unknown) => err);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).statusCode).toBe(502);
  });
});
