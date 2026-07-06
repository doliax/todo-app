export interface Tag {
  id: number;
  userId: number;
  name: string;
  color: string | null;
}

export interface TagRow {
  id: number;
  user_id: number;
  name: string;
  color: string | null;
}

export function rowToTag(row: TagRow): Tag {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    color: row.color,
  };
}
