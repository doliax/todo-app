import { getDb } from "../db/index.js";
import { rowToTask, type Priority, type Task, type TaskRow } from "../models/task.js";
import { tagRepository } from "./tagRepository.js";

export interface CreateTaskInput {
  projectId: number;
  title: string;
  priority?: Priority | undefined;
  dueDate?: string | null | undefined;
}

export interface UpdateTaskInput {
  title?: string;
  completed?: boolean;
  priority?: Priority;
  dueDate?: string | null;
}

export interface TaskFilters {
  q?: string;
  completed?: boolean;
  priority?: Priority;
  tag?: string;
  sort?: "createdAt" | "dueDate" | "priority" | "title";
  order?: "asc" | "desc";
}

const SORT_COLUMNS: Record<NonNullable<TaskFilters["sort"]>, string> = {
  createdAt: "tasks.created_at",
  dueDate: "tasks.due_date",
  priority: "tasks.priority",
  title: "tasks.title",
};

function attachTags(rows: TaskRow[]): Task[] {
  const tagsByTask = tagRepository.findAllForTasks(rows.map((row) => row.id));
  return rows.map((row) => rowToTask(row, tagsByTask.get(row.id) ?? []));
}

export const taskRepository = {
  findAllByProject(projectId: number, filters: TaskFilters = {}): Task[] {
    const clauses = ["tasks.project_id = ?"];
    const params: (string | number)[] = [projectId];
    let joinTags = false;

    if (filters.q) {
      clauses.push("tasks.title LIKE ?");
      params.push(`%${filters.q}%`);
    }
    if (filters.completed !== undefined) {
      clauses.push("tasks.completed = ?");
      params.push(filters.completed ? 1 : 0);
    }
    if (filters.priority) {
      clauses.push("tasks.priority = ?");
      params.push(filters.priority);
    }
    if (filters.tag) {
      joinTags = true;
      clauses.push("tags.name = ?");
      params.push(filters.tag);
    }

    const sortColumn = SORT_COLUMNS[filters.sort ?? "createdAt"];
    const order = filters.order === "asc" ? "ASC" : "DESC";

    const sql = `
      SELECT DISTINCT tasks.* FROM tasks
      ${joinTags ? "JOIN task_tags ON task_tags.task_id = tasks.id JOIN tags ON tags.id = task_tags.tag_id" : ""}
      WHERE ${clauses.join(" AND ")}
      ORDER BY ${sortColumn} ${order}, tasks.id ASC
    `;

    const rows = getDb()
      .prepare(sql)
      .all(...params) as unknown as TaskRow[];
    return attachTags(rows);
  },

  findById(id: number): Task | undefined {
    const row = getDb().prepare("SELECT * FROM tasks WHERE id = ?").get(id) as
      | TaskRow
      | undefined;
    if (!row) return undefined;
    return attachTags([row])[0];
  },

  create(input: CreateTaskInput): Task {
    const now = new Date().toISOString();
    const result = getDb()
      .prepare(
        "INSERT INTO tasks (project_id, title, completed, priority, due_date, created_at, updated_at) VALUES (?, ?, 0, ?, ?, ?, ?)",
      )
      .run(
        input.projectId,
        input.title,
        input.priority ?? "medium",
        input.dueDate ?? null,
        now,
        now,
      );
    const id = Number(result.lastInsertRowid);
    return this.findById(id)!;
  },

  update(id: number, input: UpdateTaskInput): Task | undefined {
    const existing = getDb().prepare("SELECT * FROM tasks WHERE id = ?").get(id) as
      | TaskRow
      | undefined;
    if (!existing) return undefined;

    const title = input.title ?? existing.title;
    const completed = input.completed ?? Boolean(existing.completed);
    const priority = input.priority ?? existing.priority;
    const dueDate = input.dueDate !== undefined ? input.dueDate : existing.due_date;
    const now = new Date().toISOString();

    getDb()
      .prepare(
        "UPDATE tasks SET title = ?, completed = ?, priority = ?, due_date = ?, updated_at = ? WHERE id = ?",
      )
      .run(title, completed ? 1 : 0, priority, dueDate, now, id);

    return this.findById(id);
  },

  remove(id: number): boolean {
    const result = getDb().prepare("DELETE FROM tasks WHERE id = ?").run(id);
    return result.changes > 0;
  },

  setTags(taskId: number, tagIds: number[]): void {
    tagRepository.detachAll(taskId);
    for (const tagId of tagIds) tagRepository.attach(taskId, tagId);
  },
};
