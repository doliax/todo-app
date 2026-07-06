import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../api";
import type { Project } from "../types";
import {
  createProject,
  currentProject,
  currentProjectId,
  deleteProject,
  loadProjects,
  projects,
  selectProject,
} from "./projects";
import { tasks } from "./tasks";

vi.mock("../api", () => ({
  api: {
    projects: {
      list: vi.fn(),
      create: vi.fn(),
      remove: vi.fn(),
    },
    tasks: {
      list: vi.fn(),
    },
  },
}));

function mockedProject(overrides: Partial<Pick<Project, "id" | "name">> = {}): Project {
  return {
    id: overrides.id ?? 1,
    userId: 1,
    name: overrides.name ?? "Inbox",
    color: null,
    isDefault: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("state/projects", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    projects.value = [];
    currentProjectId.value = null;
    tasks.value = [];
    vi.mocked(api.tasks.list).mockResolvedValue([]);
  });

  it("loadProjects reutiliza los proyectos existentes y selecciona el primero", async () => {
    vi.mocked(api.projects.list).mockResolvedValue([
      mockedProject({ id: 7, name: "Trabajo" }),
      mockedProject({ id: 8, name: "Personal" }),
    ]);

    await loadProjects();

    expect(currentProjectId.value).toBe(7);
    expect(api.projects.create).not.toHaveBeenCalled();
    expect(currentProject.value?.name).toBe("Trabajo");
  });

  it("loadProjects crea un proyecto Inbox si el usuario no tiene ninguno", async () => {
    vi.mocked(api.projects.list).mockResolvedValue([]);
    vi.mocked(api.projects.create).mockResolvedValue(mockedProject({ id: 9, name: "Inbox" }));

    await loadProjects();

    expect(api.projects.create).toHaveBeenCalledWith("Inbox");
    expect(currentProjectId.value).toBe(9);
  });

  it("selectProject cambia el proyecto activo y recarga las tareas", async () => {
    projects.value = [mockedProject({ id: 1 }), mockedProject({ id: 2, name: "Otro" })];
    currentProjectId.value = 1;

    await selectProject(2);

    expect(currentProjectId.value).toBe(2);
    expect(api.tasks.list).toHaveBeenCalledWith(2, expect.any(Object));
  });

  it("createProject añade el proyecto y lo selecciona", async () => {
    projects.value = [mockedProject({ id: 1 })];
    currentProjectId.value = 1;
    vi.mocked(api.projects.create).mockResolvedValue(mockedProject({ id: 2, name: "Nuevo" }));

    await createProject("Nuevo");

    expect(projects.value.map((p) => p.id)).toEqual([1, 2]);
    expect(currentProjectId.value).toBe(2);
  });

  it("deleteProject elimina el proyecto y selecciona otro si era el activo", async () => {
    projects.value = [mockedProject({ id: 1 }), mockedProject({ id: 2, name: "Otro" })];
    currentProjectId.value = 1;

    await deleteProject(1);

    expect(projects.value.map((p) => p.id)).toEqual([2]);
    expect(currentProjectId.value).toBe(2);
  });

  it("deleteProject crea un Inbox nuevo si se elimina el último proyecto", async () => {
    projects.value = [mockedProject({ id: 1 })];
    currentProjectId.value = 1;
    vi.mocked(api.projects.create).mockResolvedValue(mockedProject({ id: 3, name: "Inbox" }));

    await deleteProject(1);

    expect(api.projects.create).toHaveBeenCalledWith("Inbox");
    expect(currentProjectId.value).toBe(3);
    expect(projects.value.map((p) => p.id)).toEqual([3]);
  });
});
