import type { Migration } from "../migrator.js";

export const migration0003: Migration = {
  version: 3,
  name: "projects_and_task_scoping",
  up(db) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        color TEXT,
        is_default INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
    `);

    // SQLite can't add a NOT NULL column without a constant DEFAULT, and a
    // constant default would be meaningless for a real per-user foreign key.
    // Confirmed clean cutover: this app has no real users/tasks in
    // practice yet, so pre-existing rows (which can't have a project) are
    // discarded rather than backfilled onto a synthetic project.
    // project_id is enforced NOT NULL at the application layer instead
    // (Zod schema + service layer), matching how ownership is already
    // enforced in code rather than via DB constraints elsewhere.
    db.exec(`
      ALTER TABLE tasks ADD COLUMN project_id INTEGER REFERENCES projects(id) ON DELETE CASCADE;
      DELETE FROM tasks WHERE project_id IS NULL;
      CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON tasks(project_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_project_completed ON tasks(project_id, completed);
    `);
  },
};
