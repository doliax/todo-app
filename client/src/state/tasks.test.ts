import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../api";
import type { Task } from "../types";
import { currentProjectId } from "./projects";
import { filter, filteredTasks, loadTasks, removeTask, tasks, upsertTask } from "./tasks";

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

function mockedTask(overrides: Partial<Pick<Task, "id" | "completed">> = {}): Task {
  return {
    id: overrides.id ?? 1,
    title: "Tarea",
    completed: overrides.completed ?? false,
    priority: "medium",
    dueDate: null,
    tags: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("state/tasks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tasks.value = [];
    filter.value = "all";
    currentProjectId.value = null;
  });

  it("filtra por activas y completadas", () => {
    tasks.value = [
      mockedTask({ id: 1, completed: false }),
      mockedTask({ id: 2, completed: true }),
    ];

    filter.value = "active";
    expect(filteredTasks.value.map((t) => t.id)).toEqual([1]);

    filter.value = "completed";
    expect(filteredTasks.value.map((t) => t.id)).toEqual([2]);

    filter.value = "all";
    expect(filteredTasks.value).toHaveLength(2);
  });

  it("upsertTask añade o reemplaza una tarea por id", () => {
    upsertTask(mockedTask({ id: 1 }));
    expect(tasks.value).toHaveLength(1);

    upsertTask(mockedTask({ id: 1, completed: true }));
    expect(tasks.value).toHaveLength(1);
    expect(tasks.value[0]?.completed).toBe(true);
  });

  it("removeTask elimina la tarea por id", () => {
    tasks.value = [mockedTask({ id: 1 }), mockedTask({ id: 2 })];
    removeTask(1);
    expect(tasks.value.map((t) => t.id)).toEqual([2]);
  });

  it("loadTasks no hace nada sin un proyecto seleccionado", async () => {
    currentProjectId.value = null;
    await loadTasks();
    expect(api.tasks.list).not.toHaveBeenCalled();
  });

  it("loadTasks carga las tareas del proyecto seleccionado", async () => {
    currentProjectId.value = 5;
    vi.mocked(api.tasks.list).mockResolvedValue([mockedTask({ id: 1 })]);

    await loadTasks();

    expect(api.tasks.list).toHaveBeenCalledWith(5, {
      q: undefined,
      priority: undefined,
      tag: undefined,
      sort: "createdAt",
      order: "desc",
    });
    expect(tasks.value).toHaveLength(1);
  });
});
