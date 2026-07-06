import { getDb } from "../db/index.js";
import { rowToProject, type Project, type ProjectRow } from "../models/project.js";

export interface CreateProjectInput {
  userId: number;
  name: string;
  color?: string | null | undefined;
}

export interface UpdateProjectInput {
  name?: string;
  color?: string | null;
}

export const projectRepository = {
  findAllByUser(userId: number): Project[] {
    const rows = getDb()
      .prepare("SELECT * FROM projects WHERE user_id = ? ORDER BY id ASC")
      .all(userId) as unknown as ProjectRow[];
    return rows.map(rowToProject);
  },

  findById(id: number): Project | undefined {
    const row = getDb().prepare("SELECT * FROM projects WHERE id = ?").get(id) as
      | ProjectRow
      | undefined;
    return row ? rowToProject(row) : undefined;
  },

  create(input: CreateProjectInput): Project {
    const now = new Date().toISOString();
    const result = getDb()
      .prepare(
        "INSERT INTO projects (user_id, name, color, is_default, created_at, updated_at) VALUES (?, ?, ?, 0, ?, ?)",
      )
      .run(input.userId, input.name, input.color ?? null, now, now);
    const id = Number(result.lastInsertRowid);
    return this.findById(id)!;
  },

  update(id: number, input: UpdateProjectInput): Project | undefined {
    const existing = this.findById(id);
    if (!existing) return undefined;

    const name = input.name ?? existing.name;
    const color = input.color !== undefined ? input.color : existing.color;
    const now = new Date().toISOString();

    getDb()
      .prepare("UPDATE projects SET name = ?, color = ?, updated_at = ? WHERE id = ?")
      .run(name, color, now, id);

    return this.findById(id);
  },

  remove(id: number): boolean {
    const result = getDb().prepare("DELETE FROM projects WHERE id = ?").run(id);
    return result.changes > 0;
  },
};
