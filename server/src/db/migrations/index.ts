import type { Migration } from "../migrator.js";
import { migration0001 } from "./0001_initial.js";
import { migration0002 } from "./0002_users_and_sessions.js";
import { migration0003 } from "./0003_projects.js";
import { migration0004 } from "./0004_task_fields_tags_subtasks.js";
import { migration0005 } from "./0005_pisos_valencia.js";

export const migrations: Migration[] = [
  migration0001,
  migration0002,
  migration0003,
  migration0004,
  migration0005,
];
