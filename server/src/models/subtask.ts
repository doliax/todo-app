export interface Subtask {
  id: number;
  taskId: number;
  title: string;
  completed: boolean;
  position: number;
  createdAt: string;
  updatedAt: string;
}

export interface SubtaskRow {
  id: number;
  task_id: number;
  title: string;
  completed: number;
  position: number;
  created_at: string;
  updated_at: string;
}

export function rowToSubtask(row: SubtaskRow): Subtask {
  return {
    id: row.id,
    taskId: row.task_id,
    title: row.title,
    completed: Boolean(row.completed),
    position: row.position,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
