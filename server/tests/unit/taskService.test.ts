import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../src/errors/AppError.js";
import { projectRepository } from "../../src/repositories/projectRepository.js";
import { tagRepository } from "../../src/repositories/tagRepository.js";
import { taskRepository } from "../../src/repositories/taskRepository.js";
import { taskService } from "../../src/services/taskService.js";

vi.mock("../../src/repositories/taskRepository.js", () => ({
  taskRepository: {
    findAllByProject: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    setTags: vi.fn(),
  },
}));

vi.mock("../../src/repositories/projectRepository.js", () => ({
  projectRepository: {
    findById: vi.fn(),
  },
}));

vi.mock("../../src/repositories/tagRepository.js", () => ({
  tagRepository: {
    findByName: vi.fn(),
    create: vi.fn(),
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

const mockedTask = {
  id: 1,
  projectId: 10,
  title: "Tarea de prueba",
  completed: false,
  priority: "medium" as const,
  dueDate: null,
  tags: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("taskService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(projectRepository.findById).mockReturnValue(mockedProject);
  });

  it("delega el listado en el repositorio si el proyecto pertenece al usuario", () => {
    vi.mocked(taskRepository.findAllByProject).mockReturnValue([mockedTask]);
    expect(taskService.listTasks(10, 1)).toEqual([mockedTask]);
    expect(taskRepository.findAllByProject).toHaveBeenCalledWith(10, {});
  });

  it("lanza NotFoundError al listar un proyecto de otro usuario", () => {
    vi.mocked(projectRepository.findById).mockReturnValue({ ...mockedProject, userId: 999 });
    expect(() => taskService.listTasks(10, 1)).toThrow(NotFoundError);
  });

  it("crea una tarea delegando el título", () => {
    vi.mocked(taskRepository.create).mockReturnValue(mockedTask);
    const result = taskService.createTask(10, 1, { title: "Tarea de prueba" });
    expect(taskRepository.create).toHaveBeenCalledWith({
      projectId: 10,
      title: "Tarea de prueba",
      priority: undefined,
      dueDate: undefined,
    });
    expect(result).toEqual(mockedTask);
  });

  it("crea una tarea con etiquetas nuevas y existentes", () => {
    const created = { ...mockedTask, id: 2 };
    const withTags = { ...created, tags: [{ id: 5, userId: 1, name: "urgente", color: null }] };
    vi.mocked(taskRepository.create).mockReturnValue(created);
    vi.mocked(tagRepository.findByName).mockReturnValue(undefined);
    vi.mocked(tagRepository.create).mockReturnValue({ id: 5, userId: 1, name: "urgente", color: null });
    vi.mocked(taskRepository.findById).mockReturnValue(withTags);

    const result = taskService.createTask(10, 1, { title: "Con etiqueta", tagNames: ["urgente"] });

    expect(tagRepository.create).toHaveBeenCalledWith({ userId: 1, name: "urgente" });
    expect(taskRepository.setTags).toHaveBeenCalledWith(2, [5]);
    expect(result).toEqual(withTags);
  });

  it("recupera el id de la etiqueta si create() choca con una creada concurrentemente", () => {
    const created = { ...mockedTask, id: 2 };
    const concurrentTag = { id: 7, userId: 1, name: "urgente", color: null };
    vi.mocked(taskRepository.create).mockReturnValue(created);
    vi.mocked(tagRepository.findByName)
      .mockReturnValueOnce(undefined) // primer chequeo: no existe todavía
      .mockReturnValueOnce(concurrentTag); // tras el fallo de create(): otra request ya la creó
    vi.mocked(tagRepository.create).mockImplementation(() => {
      throw new Error("UNIQUE constraint failed: tags.user_id, tags.name");
    });
    vi.mocked(taskRepository.findById).mockReturnValue({ ...created, tags: [concurrentTag] });

    const result = taskService.createTask(10, 1, { title: "Con etiqueta", tagNames: ["urgente"] });

    expect(taskRepository.setTags).toHaveBeenCalledWith(2, [7]);
    expect(result.tags).toEqual([concurrentTag]);
  });

  it("propaga el error si la etiqueta sigue sin poder resolverse tras el conflicto", () => {
    vi.mocked(taskRepository.create).mockReturnValue(mockedTask);
    vi.mocked(tagRepository.findByName).mockReturnValue(undefined);
    vi.mocked(tagRepository.create).mockImplementation(() => {
      throw new Error("disco lleno");
    });

    expect(() =>
      taskService.createTask(10, 1, { title: "Con etiqueta", tagNames: ["urgente"] }),
    ).toThrow("disco lleno");
  });

  it("lanza NotFoundError al actualizar una tarea inexistente", () => {
    vi.mocked(taskRepository.findById).mockReturnValue(undefined);
    expect(() => taskService.updateTask(999, 1, { completed: true })).toThrow(NotFoundError);
  });

  it("actualiza una tarea existente", () => {
    const updated = { ...mockedTask, completed: true };
    vi.mocked(taskRepository.findById)
      .mockReturnValueOnce(mockedTask)
      .mockReturnValueOnce(updated);

    expect(taskService.updateTask(1, 1, { completed: true })).toEqual(updated);
    expect(taskRepository.update).toHaveBeenCalledWith(1, { completed: true });
  });

  it("lanza NotFoundError al actualizar la tarea de otro usuario", () => {
    vi.mocked(taskRepository.findById).mockReturnValue(mockedTask);
    vi.mocked(projectRepository.findById).mockReturnValue({ ...mockedProject, userId: 999 });
    expect(() => taskService.updateTask(1, 1, { completed: true })).toThrow(NotFoundError);
  });

  it("lanza NotFoundError al eliminar una tarea inexistente", () => {
    vi.mocked(taskRepository.findById).mockReturnValue(undefined);
    expect(() => taskService.deleteTask(999, 1)).toThrow(NotFoundError);
  });

  it("elimina una tarea existente sin lanzar", () => {
    vi.mocked(taskRepository.findById).mockReturnValue(mockedTask);
    expect(() => taskService.deleteTask(1, 1)).not.toThrow();
    expect(taskRepository.remove).toHaveBeenCalledWith(1);
  });
});
