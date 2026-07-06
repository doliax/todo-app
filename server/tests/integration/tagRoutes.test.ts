import type { Express } from "express";
import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { registerAndLogin } from "../helpers/auth.js";
import { resetDb } from "../helpers/resetDb.js";

let app: Express;

beforeEach(() => {
  resetDb();
  app = createApp();
});

describe("API /api/tags", () => {
  it("rechaza el acceso sin autenticación", async () => {
    const res = await request(app).get("/api/tags");
    expect(res.status).toBe(401);
  });

  it("crea y lista etiquetas del usuario autenticado", async () => {
    const { agent } = await registerAndLogin(app);

    const created = await agent.post("/api/tags").send({ name: "urgente", color: "#ef4444" });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ name: "urgente", color: "#ef4444" });

    const list = await agent.get("/api/tags");
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
  });

  it("rechaza una etiqueta duplicada para el mismo usuario", async () => {
    const { agent } = await registerAndLogin(app);
    await agent.post("/api/tags").send({ name: "urgente" });
    const res = await agent.post("/api/tags").send({ name: "urgente" });
    expect(res.status).toBe(409);
  });

  it("rechaza una etiqueta sin nombre", async () => {
    const { agent } = await registerAndLogin(app);
    const res = await agent.post("/api/tags").send({ name: "" });
    expect(res.status).toBe(400);
  });

  it("permite el mismo nombre de etiqueta para usuarios distintos", async () => {
    const { agent: agentA } = await registerAndLogin(app);
    const { agent: agentB } = await registerAndLogin(app);

    const resA = await agentA.post("/api/tags").send({ name: "personal" });
    const resB = await agentB.post("/api/tags").send({ name: "personal" });

    expect(resA.status).toBe(201);
    expect(resB.status).toBe(201);
  });

  it("devuelve 404 al eliminar la etiqueta de otro usuario", async () => {
    const { agent: agentA } = await registerAndLogin(app);
    const created = await agentA.post("/api/tags").send({ name: "de-a" });

    const { agent: agentB } = await registerAndLogin(app);
    const res = await agentB.delete(`/api/tags/${created.body.id}`);
    expect(res.status).toBe(404);
  });

  it("elimina una etiqueta propia", async () => {
    const { agent } = await registerAndLogin(app);
    const created = await agent.post("/api/tags").send({ name: "temporal" });
    const res = await agent.delete(`/api/tags/${created.body.id}`);
    expect(res.status).toBe(204);
  });
});
