import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../src/errors/AppError.js";
import { projectRepository } from "../../src/repositories/projectRepository.js";
import { subtaskRepository } from "../../src/repositories/subtaskRepository.js";
import { taskRepository } from "../../src/repositories/taskRepository.js";
import { subtaskService } from "../../src/services/subtaskService.js";

vi.mock("../../src/repositories/subtaskRepository.js", () => ({
  subtaskRepository: {
    findAllByTask: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock("../../src/repositories/taskRepository.js", () => ({
  taskRepository: {
    findById: vi.fn(),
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

const mockedTask = {
  id: 1,
  projectId: 10,
  title: "Tarea",
  completed: false,
  priority: "medium" as const,
  dueDate: null,
  tags: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const mockedSubtask = {
  id: 1,
  taskId: 1,
  title: "Paso 1",
  completed: false,
  position: 0,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("subtaskService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(taskRepository.findById).mockReturnValue(mockedTask);
    vi.mocked(projectRepository.findById).mockReturnValue(mockedProject);
  });

  it("lista las subtareas de una tarea propia", () => {
    vi.mocked(subtaskRepository.findAllByTask).mockReturnValue([mockedSubtask]);
    expect(subtaskService.listSubtasks(1, 1)).toEqual([mockedSubtask]);
  });

  it("lanza NotFoundError al listar subtareas de la tarea de otro usuario", () => {
    vi.mocked(projectRepository.findById).mockReturnValue({ ...mockedProject, userId: 999 });
    expect(() => subtaskService.listSubtasks(1, 1)).toThrow(NotFoundError);
  });

  it("crea una subtarea para una tarea propia", () => {
    vi.mocked(subtaskRepository.create).mockReturnValue(mockedSubtask);
    expect(subtaskService.createSubtask(1, 1, "Paso 1")).toEqual(mockedSubtask);
  });

  it("lanza NotFoundError al actualizar una subtarea inexistente", () => {
    vi.mocked(subtaskRepository.findById).mockReturnValue(undefined);
    expect(() => subtaskService.updateSubtask(999, 1, { completed: true })).toThrow(
      NotFoundError,
    );
  });

  it("actualiza una subtarea propia", () => {
    vi.mocked(subtaskRepository.findById).mockReturnValue(mockedSubtask);
    const updated = { ...mockedSubtask, completed: true };
    vi.mocked(subtaskRepository.update).mockReturnValue(updated);
    expect(subtaskService.updateSubtask(1, 1, { completed: true })).toEqual(updated);
  });

  it("lanza NotFoundError al actualizar la subtarea de otro usuario", () => {
    vi.mocked(subtaskRepository.findById).mockReturnValue(mockedSubtask);
    vi.mocked(projectRepository.findById).mockReturnValue({ ...mockedProject, userId: 999 });
    expect(() => subtaskService.updateSubtask(1, 1, { completed: true })).toThrow(NotFoundError);
  });

  it("elimina una subtarea propia", () => {
    vi.mocked(subtaskRepository.findById).mockReturnValue(mockedSubtask);
    expect(() => subtaskService.deleteSubtask(1, 1)).not.toThrow();
    expect(subtaskRepository.remove).toHaveBeenCalledWith(1);
  });
});
