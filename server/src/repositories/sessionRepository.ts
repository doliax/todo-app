import { getDb } from "../db/index.js";
import { rowToSession, type Session, type SessionRow } from "../models/session.js";

export interface CreateSessionInput {
  id: string;
  userId: number;
  expiresAt: string;
}

export const sessionRepository = {
  findById(id: string): Session | undefined {
    const row = getDb().prepare("SELECT * FROM sessions WHERE id = ?").get(id) as
      | SessionRow
      | undefined;
    return row ? rowToSession(row) : undefined;
  },

  create(input: CreateSessionInput): Session {
    const now = new Date().toISOString();
    getDb()
      .prepare("INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
      .run(input.id, input.userId, input.expiresAt, now);
    return this.findById(input.id)!;
  },

  deleteById(id: string): void {
    getDb().prepare("DELETE FROM sessions WHERE id = ?").run(id);
  },

  deleteExpired(): void {
    getDb().prepare("DELETE FROM sessions WHERE expires_at < ?").run(new Date().toISOString());
  },
};
