import type { Task } from "./types";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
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

export const api = {
  async list(): Promise<Task[]> {
    return handle<Task[]>(await fetch("/api/tasks"));
  },

  async create(title: string): Promise<Task> {
    return handle<Task>(
      await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      }),
    );
  },

  async update(id: number, updates: Partial<Pick<Task, "title" | "completed">>): Promise<Task> {
    return handle<Task>(
      await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      }),
    );
  },

  async remove(id: number): Promise<void> {
    return handle<void>(await fetch(`/api/tasks/${id}`, { method: "DELETE" }));
  },
};
