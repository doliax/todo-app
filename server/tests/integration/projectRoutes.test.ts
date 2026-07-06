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

describe("API /api/projects", () => {
  it("rechaza el acceso sin autenticación", async () => {
    const res = await request(app).get("/api/projects");
    expect(res.status).toBe(401);
  });

  it("crea y lista proyectos del usuario autenticado", async () => {
    const { agent } = await registerAndLogin(app);

    const created = await agent.post("/api/projects").send({ name: "Trabajo", color: "#6366f1" });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ name: "Trabajo", color: "#6366f1" });

    const list = await agent.get("/api/projects");
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
  });

  it("rechaza un proyecto sin nombre", async () => {
    const { agent } = await registerAndLogin(app);
    const res = await agent.post("/api/projects").send({ name: "" });
    expect(res.status).toBe(400);
  });

  it("actualiza un proyecto propio", async () => {
    const { agent } = await registerAndLogin(app);
    const created = await agent.post("/api/projects").send({ name: "Trabajo" });
    const res = await agent.patch(`/api/projects/${created.body.id}`).send({ name: "Personal" });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("Personal");
  });

  it("devuelve 404 al leer el proyecto de otro usuario", async () => {
    const { agent: agentA } = await registerAndLogin(app);
    const created = await agentA.post("/api/projects").send({ name: "Privado de A" });

    const { agent: agentB } = await registerAndLogin(app);
    const res = await agentB.get(`/api/projects/${created.body.id}`);
    expect(res.status).toBe(404);
  });

  it("devuelve 404 al eliminar el proyecto de otro usuario", async () => {
    const { agent: agentA } = await registerAndLogin(app);
    const created = await agentA.post("/api/projects").send({ name: "Privado de A" });

    const { agent: agentB } = await registerAndLogin(app);
    const res = await agentB.delete(`/api/projects/${created.body.id}`);
    expect(res.status).toBe(404);
  });

  it("elimina un proyecto propio", async () => {
    const { agent } = await registerAndLogin(app);
    const created = await agent.post("/api/projects").send({ name: "Temporal" });
    const res = await agent.delete(`/api/projects/${created.body.id}`);
    expect(res.status).toBe(204);
  });
});
