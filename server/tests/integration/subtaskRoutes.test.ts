import type { Express } from "express";
import { beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../../src/app.js";
import { registerAndLogin } from "../helpers/auth.js";
import { resetDb } from "../helpers/resetDb.js";

let app: Express;

beforeEach(() => {
  resetDb();
  app = createApp();
});

async function setupTask() {
  const { agent } = await registerAndLogin(app);
  const project = await agent.post("/api/projects").send({ name: "Inbox" });
  const task = await agent.post("/api/tasks").send({ projectId: project.body.id, title: "Tarea" });
  return { agent, taskId: task.body.id as number };
}

describe("API /api/tasks/:taskId/subtasks", () => {
  it("crea y lista subtareas de una tarea propia", async () => {
    const { agent, taskId } = await setupTask();

    const created = await agent.post(`/api/tasks/${taskId}/subtasks`).send({ title: "Paso 1" });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ title: "Paso 1", completed: false, position: 0 });

    const created2 = await agent.post(`/api/tasks/${taskId}/subtasks`).send({ title: "Paso 2" });
    expect(created2.body.position).toBe(1);

    const list = await agent.get(`/api/tasks/${taskId}/subtasks`);
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(2);
  });

  it("rechaza una subtarea sin título", async () => {
    const { agent, taskId } = await setupTask();
    const res = await agent.post(`/api/tasks/${taskId}/subtasks`).send({ title: "" });
    expect(res.status).toBe(400);
  });

  it("marca una subtarea como completada", async () => {
    const { agent, taskId } = await setupTask();
    const created = await agent.post(`/api/tasks/${taskId}/subtasks`).send({ title: "Paso 1" });

    const res = await agent
      .patch(`/api/tasks/${taskId}/subtasks/${created.body.id}`)
      .send({ completed: true });
    expect(res.status).toBe(200);
    expect(res.body.completed).toBe(true);
  });

  it("elimina una subtarea", async () => {
    const { agent, taskId } = await setupTask();
    const created = await agent.post(`/api/tasks/${taskId}/subtasks`).send({ title: "Paso 1" });

    const res = await agent.delete(`/api/tasks/${taskId}/subtasks/${created.body.id}`);
    expect(res.status).toBe(204);

    const list = await agent.get(`/api/tasks/${taskId}/subtasks`);
    expect(list.body).toHaveLength(0);
  });

  it("devuelve 404 al listar subtareas de la tarea de otro usuario", async () => {
    const { taskId } = await setupTask();
    const { agent: agentB } = await registerAndLogin(app);

    const res = await agentB.get(`/api/tasks/${taskId}/subtasks`);
    expect(res.status).toBe(404);
  });

  it("devuelve 404 al actualizar la subtarea de otro usuario", async () => {
    const { agent, taskId } = await setupTask();
    const created = await agent.post(`/api/tasks/${taskId}/subtasks`).send({ title: "Paso 1" });

    const { agent: agentB } = await registerAndLogin(app);
    const res = await agentB
      .patch(`/api/tasks/${taskId}/subtasks/${created.body.id}`)
      .send({ completed: true });
    expect(res.status).toBe(404);
  });
});
