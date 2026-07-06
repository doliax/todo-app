import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotFoundError } from "../../src/errors/AppError.js";
import { projectRepository } from "../../src/repositories/projectRepository.js";
import { projectService } from "../../src/services/projectService.js";

vi.mock("../../src/repositories/projectRepository.js", () => ({
  projectRepository: {
    findAllByUser: vi.fn(),
    findById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

const mockedProject = {
  id: 1,
  userId: 1,
  name: "Inbox",
  color: null,
  isDefault: false,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("projectService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lista los proyectos del usuario", () => {
    vi.mocked(projectRepository.findAllByUser).mockReturnValue([mockedProject]);
    expect(projectService.listProjects(1)).toEqual([mockedProject]);
  });

  it("crea un proyecto para el usuario", () => {
    vi.mocked(projectRepository.create).mockReturnValue(mockedProject);
    const result = projectService.createProject(1, "Inbox");
    expect(projectRepository.create).toHaveBeenCalledWith({
      userId: 1,
      name: "Inbox",
      color: undefined,
    });
    expect(result).toEqual(mockedProject);
  });

  it("lanza NotFoundError al leer un proyecto de otro usuario", () => {
    vi.mocked(projectRepository.findById).mockReturnValue({ ...mockedProject, userId: 999 });
    expect(() => projectService.getProject(1, 1)).toThrow(NotFoundError);
  });

  it("lanza NotFoundError si el proyecto no existe", () => {
    vi.mocked(projectRepository.findById).mockReturnValue(undefined);
    expect(() => projectService.getProject(1, 1)).toThrow(NotFoundError);
  });

  it("actualiza un proyecto propio", () => {
    vi.mocked(projectRepository.findById).mockReturnValue(mockedProject);
    const updated = { ...mockedProject, name: "Renombrado" };
    vi.mocked(projectRepository.update).mockReturnValue(updated);
    expect(projectService.updateProject(1, 1, { name: "Renombrado" })).toEqual(updated);
  });

  it("lanza NotFoundError al actualizar el proyecto de otro usuario", () => {
    vi.mocked(projectRepository.findById).mockReturnValue({ ...mockedProject, userId: 999 });
    expect(() => projectService.updateProject(1, 1, { name: "Renombrado" })).toThrow(
      NotFoundError,
    );
  });

  it("elimina un proyecto propio", () => {
    vi.mocked(projectRepository.findById).mockReturnValue(mockedProject);
    expect(() => projectService.deleteProject(1, 1)).not.toThrow();
    expect(projectRepository.remove).toHaveBeenCalledWith(1);
  });
});
