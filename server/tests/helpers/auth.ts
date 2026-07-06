import type { Express } from "express";
import request from "supertest";

export interface RegisteredUser {
  agent: ReturnType<typeof request.agent>;
  userId: number;
}

let counter = 0;

export async function registerAndLogin(
  app: Express,
  overrides: Partial<{ email: string; password: string; displayName: string }> = {},
): Promise<RegisteredUser> {
  counter += 1;
  const email = overrides.email ?? `user-${counter}@example.com`;
  const password = overrides.password ?? "supersecreta";
  const displayName = overrides.displayName ?? "Usuaria de prueba";

  const agent = request.agent(app);
  const res = await agent.post("/api/auth/register").send({ email, password, displayName });

  return { agent, userId: res.body.id };
}
