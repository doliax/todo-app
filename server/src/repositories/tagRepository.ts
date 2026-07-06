import { getDb } from "../db/index.js";
import { rowToTag, type Tag, type TagRow } from "../models/tag.js";

export interface CreateTagInput {
  userId: number;
  name: string;
  color?: string | null | undefined;
}

export const tagRepository = {
  findAllByUser(userId: number): Tag[] {
    const rows = getDb()
      .prepare("SELECT * FROM tags WHERE user_id = ? ORDER BY name ASC")
      .all(userId) as unknown as TagRow[];
    return rows.map(rowToTag);
  },

  findById(id: number): Tag | undefined {
    const row = getDb().prepare("SELECT * FROM tags WHERE id = ?").get(id) as TagRow | undefined;
    return row ? rowToTag(row) : undefined;
  },

  findByName(userId: number, name: string): Tag | undefined {
    const row = getDb()
      .prepare("SELECT * FROM tags WHERE user_id = ? AND name = ?")
      .get(userId, name) as TagRow | undefined;
    return row ? rowToTag(row) : undefined;
  },

  create(input: CreateTagInput): Tag {
    const result = getDb()
      .prepare("INSERT INTO tags (user_id, name, color) VALUES (?, ?, ?)")
      .run(input.userId, input.name, input.color ?? null);
    const id = Number(result.lastInsertRowid);
    return this.findById(id)!;
  },

  remove(id: number): boolean {
    const result = getDb().prepare("DELETE FROM tags WHERE id = ?").run(id);
    return result.changes > 0;
  },

  findAllForTasks(taskIds: number[]): Map<number, Tag[]> {
    const map = new Map<number, Tag[]>();
    if (taskIds.length === 0) return map;

    const placeholders = taskIds.map(() => "?").join(", ");
    const rows = getDb()
      .prepare(
        `SELECT task_tags.task_id as task_id, tags.id as id, tags.user_id as user_id,
                tags.name as name, tags.color as color
         FROM task_tags
         JOIN tags ON tags.id = task_tags.tag_id
         WHERE task_tags.task_id IN (${placeholders})`,
      )
      .all(...taskIds) as unknown as (TagRow & { task_id: number })[];

    for (const row of rows) {
      const tag = rowToTag(row);
      const list = map.get(row.task_id) ?? [];
      list.push(tag);
      map.set(row.task_id, list);
    }
    return map;
  },

  attach(taskId: number, tagId: number): void {
    getDb()
      .prepare("INSERT OR IGNORE INTO task_tags (task_id, tag_id) VALUES (?, ?)")
      .run(taskId, tagId);
  },

  detachAll(taskId: number): void {
    getDb().prepare("DELETE FROM task_tags WHERE task_id = ?").run(taskId);
  },
};
