import { compare, hash } from "bcryptjs";
import { env } from "../config/env.js";
import { ConflictError, UnauthorizedError } from "../errors/AppError.js";
import type { User } from "../models/user.js";
import { sessionRepository } from "../repositories/sessionRepository.js";
import { userRepository } from "../repositories/userRepository.js";
import { generateSessionToken, hashSessionToken } from "../utils/sessionToken.js";

const SALT_ROUNDS = 10;

export interface AuthResult {
  user: User;
  token: string;
  expiresAt: string;
}

function issueSession(userId: number): { token: string; expiresAt: string } {
  const token = generateSessionToken();
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_MS).toISOString();
  sessionRepository.create({ id: hashSessionToken(token), userId, expiresAt });
  return { token, expiresAt };
}

export const authService = {
  async register(email: string, password: string, displayName: string): Promise<AuthResult> {
    if (userRepository.findByEmail(email)) {
      throw new ConflictError("Ya existe una cuenta con ese email");
    }

    const user = userRepository.create({
      email,
      passwordHash: await hash(password, SALT_ROUNDS),
      displayName,
    });

    return { user, ...issueSession(user.id) };
  },

  async login(email: string, password: string): Promise<AuthResult> {
    const found = userRepository.findByEmail(email);
    if (!found || !(await compare(password, found.passwordHash))) {
      throw new UnauthorizedError("Credenciales inválidas");
    }

    const user: User = {
      id: found.id,
      email: found.email,
      displayName: found.displayName,
      createdAt: found.createdAt,
      updatedAt: found.updatedAt,
    };

    return { user, ...issueSession(user.id) };
  },

  logout(token: string): void {
    sessionRepository.deleteById(hashSessionToken(token));
  },
};
