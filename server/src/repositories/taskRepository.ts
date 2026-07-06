import { getDb } from "../db/index.js";
import { rowToTask, type Task, type TaskRow } from "../models/task.js";

export interface CreateTaskInput {
  title: string;
}

export interface UpdateTaskInput {
  title?: string;
  completed?: boolean;
}

export const taskRepository = {
  findAll(): Task[] {
    const rows = getDb()
      .prepare("SELECT * FROM tasks ORDER BY id ASC")
      .all() as unknown as TaskRow[];
    return rows.map(rowToTask);
  },

  findById(id: number): Task | undefined {
    const row = getDb().prepare("SELECT * FROM tasks WHERE id = ?").get(id) as
      | TaskRow
      | undefined;
    return row ? rowToTask(row) : undefined;
  },

  create(input: CreateTaskInput): Task {
    const now = new Date().toISOString();
    const result = getDb()
      .prepare(
        "INSERT INTO tasks (title, completed, created_at, updated_at) VALUES (?, 0, ?, ?)",
      )
      .run(input.title, now, now);
    const id = Number(result.lastInsertRowid);
    return this.findById(id)!;
  },

  update(id: number, input: UpdateTaskInput): Task | undefined {
    const existing = this.findById(id);
    if (!existing) return undefined;

    const title = input.title ?? existing.title;
    const completed = input.completed ?? existing.completed;
    const now = new Date().toISOString();

    getDb()
      .prepare("UPDATE tasks SET title = ?, completed = ?, updated_at = ? WHERE id = ?")
      .run(title, completed ? 1 : 0, now, id);

    return this.findById(id);
  },

  remove(id: number): boolean {
    const result = getDb().prepare("DELETE FROM tasks WHERE id = ?").run(id);
    return result.changes > 0;
  },
};
