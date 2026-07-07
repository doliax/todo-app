import type { Priority, Project, Subtask, Tag, Task, User } from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface IntegrationsStatus {
  airtable: { configured: boolean };
}

export interface AirtableExportResult {
  exported: number;
}

export interface TaskFilters {
  q?: string;
  completed?: boolean;
  priority?: Priority;
  tag?: string;
  sort?: "createdAt" | "dueDate" | "priority" | "title";
  order?: "asc" | "desc";
}

async function handle<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T;

  const contentType = res.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json") ? await res.json() : undefined;

  if (!res.ok) {
    const message = payload?.error ?? `Error ${res.status}`;
    throw new ApiError(message, res.status);
  }

  return payload as T;
}

function jsonRequest(url: string, method: string, body?: unknown): Promise<Response> {
  return fetch(url, {
    method,
    credentials: "include",
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export const api = {
  auth: {
    async me(): Promise<User> {
      return handle<User>(await fetch("/api/auth/me", { credentials: "include" }));
    },

    async login(email: string, password: string): Promise<User> {
      return handle<User>(await jsonRequest("/api/auth/login", "POST", { email, password }));
    },

    async register(email: string, password: string, displayName: string): Promise<User> {
      return handle<User>(
        await jsonRequest("/api/auth/register", "POST", { email, password, displayName }),
      );
    },

    async logout(): Promise<void> {
      return handle<void>(await jsonRequest("/api/auth/logout", "POST"));
    },
  },

  projects: {
    async list(): Promise<Project[]> {
      return handle<Project[]>(await fetch("/api/projects", { credentials: "include" }));
    },

    async create(name: string): Promise<Project> {
      return handle<Project>(await jsonRequest("/api/projects", "POST", { name }));
    },

    async remove(id: number): Promise<void> {
      return handle<void>(await jsonRequest(`/api/projects/${id}`, "DELETE"));
    },
  },

  tasks: {
    async list(projectId: number, filters: TaskFilters = {}): Promise<Task[]> {
      const qs = buildQuery({ projectId, ...filters });
      return handle<Task[]>(await fetch(`/api/tasks${qs}`, { credentials: "include" }));
    },

    async create(
      projectId: number,
      title: string,
      extra: { priority?: Priority; dueDate?: string | null; tagNames?: string[] } = {},
    ): Promise<Task> {
      return handle<Task>(await jsonRequest("/api/tasks", "POST", { projectId, title, ...extra }));
    },

    async update(
      id: number,
      updates: Partial<Pick<Task, "title" | "completed" | "priority" | "dueDate">> & {
        tagNames?: string[];
      },
    ): Promise<Task> {
      return handle<Task>(await jsonRequest(`/api/tasks/${id}`, "PATCH", updates));
    },

    async remove(id: number): Promise<void> {
      return handle<void>(await jsonRequest(`/api/tasks/${id}`, "DELETE"));
    },
  },

  subtasks: {
    async list(taskId: number): Promise<Subtask[]> {
      return handle<Subtask[]>(
        await fetch(`/api/tasks/${taskId}/subtasks`, { credentials: "include" }),
      );
    },

    async create(taskId: number, title: string): Promise<Subtask> {
      return handle<Subtask>(await jsonRequest(`/api/tasks/${taskId}/subtasks`, "POST", { title }));
    },

    async update(
      taskId: number,
      id: number,
      updates: Partial<Pick<Subtask, "title" | "completed">>,
    ): Promise<Subtask> {
      return handle<Subtask>(
        await jsonRequest(`/api/tasks/${taskId}/subtasks/${id}`, "PATCH", updates),
      );
    },

    async remove(taskId: number, id: number): Promise<void> {
      return handle<void>(await jsonRequest(`/api/tasks/${taskId}/subtasks/${id}`, "DELETE"));
    },
  },

  integrations: {
    async status(): Promise<IntegrationsStatus> {
      return handle<IntegrationsStatus>(
        await fetch("/api/integrations", { credentials: "include" }),
      );
    },

    async exportToAirtable(projectId: number): Promise<AirtableExportResult> {
      return handle<AirtableExportResult>(
        await jsonRequest(`/api/integrations/airtable/projects/${projectId}/export`, "POST"),
      );
    },
  },

  tags: {
    async list(): Promise<Tag[]> {
      return handle<Tag[]>(await fetch("/api/tags", { credentials: "include" }));
    },

    async create(name: string, color?: string): Promise<Tag> {
      return handle<Tag>(await jsonRequest("/api/tags", "POST", { name, color }));
    },

    async remove(id: number): Promise<void> {
      return handle<void>(await jsonRequest(`/api/tags/${id}`, "DELETE"));
    },
  },
};
