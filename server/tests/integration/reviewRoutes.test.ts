import type { Express } from "express";
import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { registerAndLogin, type RegisteredUser } from "../helpers/auth.js";
import { resetDb } from "../helpers/resetDb.js";

let app: Express;

beforeEach(() => {
  resetDb();
  app = createApp();
});

async function createReview(user: RegisteredUser): Promise<number> {
  const zones = await user.agent.get("/api/zones");
  const res = await user.agent
    .post(`/api/zones/${zones.body[0].id}/reviews`)
    .send({ rating: 4, comment: "Opinión inicial" });
  return res.body.id as number;
}

describe("API /api/reviews", () => {
  it("rechaza el acceso sin autenticación", async () => {
    const res = await request(app).patch("/api/reviews/1").send({ rating: 1 });
    expect(res.status).toBe(401);
  });

  it("edita una opinión propia", async () => {
    const user = await registerAndLogin(app);
    const id = await createReview(user);

    const res = await user.agent.patch(`/api/reviews/${id}`).send({ rating: 2, comment: "Ha empeorado" });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ rating: 2, comment: "Ha empeorado" });
  });

  it("rechaza un PATCH sin campos", async () => {
    const user = await registerAndLogin(app);
    const id = await createReview(user);

    const res = await user.agent.patch(`/api/reviews/${id}`).send({});
    expect(res.status).toBe(400);
  });

  it("devuelve 404 al editar la opinión de otro usuario", async () => {
    const userA = await registerAndLogin(app);
    const id = await createReview(userA);

    const userB = await registerAndLogin(app);
    const res = await userB.agent.patch(`/api/reviews/${id}`).send({ rating: 1 });
    expect(res.status).toBe(404);
  });

  it("devuelve 404 al eliminar la opinión de otro usuario", async () => {
    const userA = await registerAndLogin(app);
    const id = await createReview(userA);

    const userB = await registerAndLogin(app);
    const res = await userB.agent.delete(`/api/reviews/${id}`);
    expect(res.status).toBe(404);
  });

  it("elimina una opinión propia", async () => {
    const user = await registerAndLogin(app);
    const id = await createReview(user);

    const res = await user.agent.delete(`/api/reviews/${id}`);
    expect(res.status).toBe(204);

    const zones = await user.agent.get("/api/zones");
    expect(zones.body[0].reviewCount).toBe(0);
  });
});
