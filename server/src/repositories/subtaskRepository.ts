import { getDb } from "../db/index.js";
import { rowToSubtask, type Subtask, type SubtaskRow } from "../models/subtask.js";

export interface CreateSubtaskInput {
  taskId: number;
  title: string;
}

export interface UpdateSubtaskInput {
  title?: string;
  completed?: boolean;
}

export const subtaskRepository = {
  findAllByTask(taskId: number): Subtask[] {
    const rows = getDb()
      .prepare("SELECT * FROM subtasks WHERE task_id = ? ORDER BY position ASC, id ASC")
      .all(taskId) as unknown as SubtaskRow[];
    return rows.map(rowToSubtask);
  },

  findById(id: number): Subtask | undefined {
    const row = getDb().prepare("SELECT * FROM subtasks WHERE id = ?").get(id) as
      | SubtaskRow
      | undefined;
    return row ? rowToSubtask(row) : undefined;
  },

  create(input: CreateSubtaskInput): Subtask {
    const now = new Date().toISOString();
    const { maxPosition } = getDb()
      .prepare(
        "SELECT COALESCE(MAX(position), -1) as maxPosition FROM subtasks WHERE task_id = ?",
      )
      .get(input.taskId) as { maxPosition: number };

    const result = getDb()
      .prepare(
        "INSERT INTO subtasks (task_id, title, completed, position, created_at, updated_at) VALUES (?, ?, 0, ?, ?, ?)",
      )
      .run(input.taskId, input.title, maxPosition + 1, now, now);
    const id = Number(result.lastInsertRowid);
    return this.findById(id)!;
  },

  update(id: number, input: UpdateSubtaskInput): Subtask | undefined {
    const existing = this.findById(id);
    if (!existing) return undefined;

    const title = input.title ?? existing.title;
    const completed = input.completed ?? existing.completed;
    const now = new Date().toISOString();

    getDb()
      .prepare("UPDATE subtasks SET title = ?, completed = ?, updated_at = ? WHERE id = ?")
      .run(title, completed ? 1 : 0, now, id);

    return this.findById(id);
  },

  remove(id: number): boolean {
    const result = getDb().prepare("DELETE FROM subtasks WHERE id = ?").run(id);
    return result.changes > 0;
  },
};
