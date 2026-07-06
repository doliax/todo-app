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

async function setupProject() {
  const { agent } = await registerAndLogin(app);
  const projectRes = await agent.post("/api/projects").send({ name: "Inbox" });
  return { agent, projectId: projectRes.body.id as number };
}

describe("API /api/tasks", () => {
  it("rechaza el acceso sin autenticación", async () => {
    const res = await request(app).get("/api/tasks?projectId=1");
    expect(res.status).toBe(401);
  });

  it("devuelve una lista vacía al inicio", async () => {
    const { agent, projectId } = await setupProject();
    const res = await agent.get(`/api/tasks?projectId=${projectId}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("crea una tarea válida", async () => {
    const { agent, projectId } = await setupProject();
    const res = await agent.post("/api/tasks").send({ projectId, title: "Escribir tests" });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ title: "Escribir tests", completed: false, projectId });
  });

  it("rechaza una tarea sin título", async () => {
    const { agent, projectId } = await setupProject();
    const res = await agent.post("/api/tasks").send({ projectId, title: "" });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it("actualiza el estado completado de una tarea", async () => {
    const { agent, projectId } = await setupProject();
    const created = await agent.post("/api/tasks").send({ projectId, title: "Marcar como hecha" });
    const res = await agent.patch(`/api/tasks/${created.body.id}`).send({ completed: true });
    expect(res.status).toBe(200);
    expect(res.body.completed).toBe(true);
  });

  it("devuelve 404 al actualizar una tarea inexistente", async () => {
    const { agent } = await setupProject();
    const res = await agent.patch("/api/tasks/999999").send({ completed: true });
    expect(res.status).toBe(404);
  });

  it("elimina una tarea existente", async () => {
    const { agent, projectId } = await setupProject();
    const created = await agent.post("/api/tasks").send({ projectId, title: "Borrar esto" });
    const res = await agent.delete(`/api/tasks/${created.body.id}`);
    expect(res.status).toBe(204);

    const list = await agent.get(`/api/tasks?projectId=${projectId}`);
    expect(list.body).toHaveLength(0);
  });

  it("devuelve 404 al eliminar una tarea inexistente", async () => {
    const { agent } = await setupProject();
    const res = await agent.delete("/api/tasks/999999");
    expect(res.status).toBe(404);
  });

  it("impide actualizar una tarea de otro usuario", async () => {
    const { agent: agentA, projectId } = await setupProject();
    const created = await agentA.post("/api/tasks").send({ projectId, title: "Privada de A" });

    const { agent: agentB } = await registerAndLogin(app);
    const res = await agentB.patch(`/api/tasks/${created.body.id}`).send({ completed: true });
    expect(res.status).toBe(404);
  });

  it("impide eliminar una tarea de otro usuario", async () => {
    const { agent: agentA, projectId } = await setupProject();
    const created = await agentA.post("/api/tasks").send({ projectId, title: "Privada de A" });

    const { agent: agentB } = await registerAndLogin(app);
    const res = await agentB.delete(`/api/tasks/${created.body.id}`);
    expect(res.status).toBe(404);

    const stillThere = await agentA.get(`/api/tasks?projectId=${projectId}`);
    expect(stillThere.body).toHaveLength(1);
  });

  it("impide listar tareas de un proyecto de otro usuario", async () => {
    const { projectId } = await setupProject();

    const { agent: agentB } = await registerAndLogin(app);
    const res = await agentB.get(`/api/tasks?projectId=${projectId}`);
    expect(res.status).toBe(404);
  });

  it("responde en /health", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });

  it("crea una tarea con prioridad, fecha límite y etiquetas", async () => {
    const { agent, projectId } = await setupProject();
    const res = await agent.post("/api/tasks").send({
      projectId,
      title: "Con campos extendidos",
      priority: "high",
      dueDate: "2026-12-31",
      tagNames: ["urgente", "trabajo"],
    });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ priority: "high", dueDate: "2026-12-31" });
    expect(res.body.tags.map((t: { name: string }) => t.name).sort()).toEqual([
      "trabajo",
      "urgente",
    ]);
  });

  it("por defecto usa prioridad media y reutiliza etiquetas existentes", async () => {
    const { agent, projectId } = await setupProject();
    const first = await agent
      .post("/api/tasks")
      .send({ projectId, title: "Primera", tagNames: ["repetida"] });
    const second = await agent
      .post("/api/tasks")
      .send({ projectId, title: "Segunda", tagNames: ["repetida"] });

    expect(first.body.priority).toBe("medium");
    expect(first.body.tags[0].id).toBe(second.body.tags[0].id);
  });

  it("rechaza una prioridad inválida", async () => {
    const { agent, projectId } = await setupProject();
    const res = await agent
      .post("/api/tasks")
      .send({ projectId, title: "Prioridad mala", priority: "altísima" });
    expect(res.status).toBe(400);
  });

  it("rechaza una fecha límite con formato inválido", async () => {
    const { agent, projectId } = await setupProject();
    const res = await agent
      .post("/api/tasks")
      .send({ projectId, title: "Fecha mala", dueDate: "31-12-2026" });
    expect(res.status).toBe(400);
  });

  it("actualiza las etiquetas de una tarea existente", async () => {
    const { agent, projectId } = await setupProject();
    const created = await agent
      .post("/api/tasks")
      .send({ projectId, title: "Con etiquetas", tagNames: ["a"] });

    const res = await agent
      .patch(`/api/tasks/${created.body.id}`)
      .send({ tagNames: ["b", "c"] });

    expect(res.status).toBe(200);
    expect(res.body.tags.map((t: { name: string }) => t.name).sort()).toEqual(["b", "c"]);
  });

  it("filtra por texto de búsqueda, prioridad y estado completado", async () => {
    const { agent, projectId } = await setupProject();
    await agent.post("/api/tasks").send({ projectId, title: "Comprar leche", priority: "low" });
    const urgent = await agent
      .post("/api/tasks")
      .send({ projectId, title: "Entregar informe", priority: "urgent" });
    await agent.patch(`/api/tasks/${urgent.body.id}`).send({ completed: true });

    const byQuery = await agent.get(`/api/tasks?projectId=${projectId}&q=informe`);
    expect(byQuery.body).toHaveLength(1);
    expect(byQuery.body[0].title).toBe("Entregar informe");

    const byPriority = await agent.get(`/api/tasks?projectId=${projectId}&priority=urgent`);
    expect(byPriority.body).toHaveLength(1);

    const byCompleted = await agent.get(`/api/tasks?projectId=${projectId}&completed=true`);
    expect(byCompleted.body).toHaveLength(1);
    expect(byCompleted.body[0].title).toBe("Entregar informe");
  });

  it("ordena por fecha límite ascendente y descendente", async () => {
    const { agent, projectId } = await setupProject();
    await agent
      .post("/api/tasks")
      .send({ projectId, title: "Más tarde", dueDate: "2026-12-31" });
    await agent.post("/api/tasks").send({ projectId, title: "Más pronto", dueDate: "2026-01-15" });

    const asc = await agent.get(
      `/api/tasks?projectId=${projectId}&sort=dueDate&order=asc`,
    );
    expect(asc.body.map((t: { title: string }) => t.title)).toEqual(["Más pronto", "Más tarde"]);

    const desc = await agent.get(
      `/api/tasks?projectId=${projectId}&sort=dueDate&order=desc`,
    );
    expect(desc.body.map((t: { title: string }) => t.title)).toEqual(["Más tarde", "Más pronto"]);
  });

  it("filtra tareas por etiqueta", async () => {
    const { agent, projectId } = await setupProject();
    await agent.post("/api/tasks").send({ projectId, title: "Con etiqueta", tagNames: ["hogar"] });
    await agent.post("/api/tasks").send({ projectId, title: "Sin etiqueta" });

    const res = await agent.get(`/api/tasks?projectId=${projectId}&tag=hogar`);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].title).toBe("Con etiqueta");
  });
});
