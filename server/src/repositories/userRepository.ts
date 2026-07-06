import { getDb } from "../db/index.js";
import { rowToUser, type User, type UserRow } from "../models/user.js";

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  displayName: string;
}

export const userRepository = {
  findById(id: number): User | undefined {
    const row = getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as
      | UserRow
      | undefined;
    return row ? rowToUser(row) : undefined;
  },

  findByEmail(email: string): (User & { passwordHash: string }) | undefined {
    const row = getDb().prepare("SELECT * FROM users WHERE email = ?").get(email) as
      | UserRow
      | undefined;
    if (!row) return undefined;
    return { ...rowToUser(row), passwordHash: row.password_hash };
  },

  create(input: CreateUserInput): User {
    const now = new Date().toISOString();
    const result = getDb()
      .prepare(
        "INSERT INTO users (email, password_hash, display_name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
      )
      .run(input.email, input.passwordHash, input.displayName, now, now);
    const id = Number(result.lastInsertRowid);
    return this.findById(id)!;
  },
};
