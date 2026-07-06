import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../src/errors/AppError.js";
import { taskRepository } from "../../src/repositories/taskRepository.js";
import { taskService } from "../../src/services/taskService.js";

vi.mock("../../src/repositories/taskRepository.js", () => ({
  taskRepository: {
    findAll: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

const mockedTask = {
  id: 1,
  title: "Tarea de prueba",
  completed: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("taskService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("delega el listado en el repositorio", () => {
    vi.mocked(taskRepository.findAll).mockReturnValue([mockedTask]);
    expect(taskService.listTasks()).toEqual([mockedTask]);
    expect(taskRepository.findAll).toHaveBeenCalledOnce();
  });

  it("crea una tarea delegando el título", () => {
    vi.mocked(taskRepository.create).mockReturnValue(mockedTask);
    const result = taskService.createTask("Tarea de prueba");
    expect(taskRepository.create).toHaveBeenCalledWith({ title: "Tarea de prueba" });
    expect(result).toEqual(mockedTask);
  });

  it("lanza NotFoundError al actualizar una tarea inexistente", () => {
    vi.mocked(taskRepository.update).mockReturnValue(undefined);
    expect(() => taskService.updateTask(999, { completed: true })).toThrow(NotFoundError);
  });

  it("actualiza una tarea existente", () => {
    const updated = { ...mockedTask, completed: true };
    vi.mocked(taskRepository.update).mockReturnValue(updated);
    expect(taskService.updateTask(1, { completed: true })).toEqual(updated);
  });

  it("lanza NotFoundError al eliminar una tarea inexistente", () => {
    vi.mocked(taskRepository.remove).mockReturnValue(false);
    expect(() => taskService.deleteTask(999)).toThrow(NotFoundError);
  });

  it("elimina una tarea existente sin lanzar", () => {
    vi.mocked(taskRepository.remove).mockReturnValue(true);
    expect(() => taskService.deleteTask(1)).not.toThrow();
  });
});
