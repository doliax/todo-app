import type { Express } from "express";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { resetAirtableEnv, stubAirtableEnv } from "../helpers/airtableEnv.js";
import { registerAndLogin } from "../helpers/auth.js";
import { resetDb } from "../helpers/resetDb.js";

let app: Express;

beforeEach(() => {
  resetDb();
  app = createApp();
});

afterEach(() => {
  vi.unstubAllGlobals();
  resetAirtableEnv();
});

describe("API /api/integrations", () => {
  it("rechaza el acceso sin autenticación", async () => {
    const res = await request(app).get("/api/integrations");
    expect(res.status).toBe(401);
  });

  it("informa de que Airtable no está configurado por defecto", async () => {
    const { agent } = await registerAndLogin(app);
    const res = await agent.get("/api/integrations");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ airtable: { configured: false } });
  });

  it("devuelve 503 al exportar sin configuración", async () => {
    const { agent } = await registerAndLogin(app);
    const project = await agent.post("/api/projects").send({ name: "Casa" });
    const res = await agent.post(`/api/integrations/airtable/projects/${project.body.id}/export`);
    expect(res.status).toBe(503);
  });

  it("rechaza un projectId inválido", async () => {
    const { agent } = await registerAndLogin(app);
    const res = await agent.post("/api/integrations/airtable/projects/abc/export");
    expect(res.status).toBe(400);
  });

  it("exporta las tareas del proyecto cuando está configurado", async () => {
    stubAirtableEnv();
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 } as Response);
    vi.stubGlobal("fetch", fetchMock);

    const { agent } = await registerAndLogin(app);
    const project = await agent.post("/api/projects").send({ name: "Casa" });
    await agent.post("/api/tasks").send({ projectId: project.body.id, title: "Comprar pan" });
    await agent.post("/api/tasks").send({ projectId: project.body.id, title: "Regar plantas" });

    const res = await agent.post(`/api/integrations/airtable/projects/${project.body.id}/export`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ exported: 2 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("devuelve 404 al exportar un proyecto de otro usuario", async () => {
    stubAirtableEnv();
    vi.stubGlobal("fetch", vi.fn());

    const owner = await registerAndLogin(app);
    const project = await owner.agent.post("/api/projects").send({ name: "Privado" });

    const intruder = await registerAndLogin(app);
    const res = await intruder.agent.post(
      `/api/integrations/airtable/projects/${project.body.id}/export`,
    );
    expect(res.status).toBe(404);
  });
});
