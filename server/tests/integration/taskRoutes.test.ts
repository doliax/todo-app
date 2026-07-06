import type { Express } from "express";
import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { getDb } from "../../src/db/index.js";

let app: Express;

beforeEach(() => {
  getDb().exec("DELETE FROM tasks");
  app = createApp();
});

describe("API /api/tasks", () => {
  it("devuelve una lista vacía al inicio", async () => {
    const res = await request(app).get("/api/tasks");
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it("crea una tarea válida", async () => {
    const res = await request(app).post("/api/tasks").send({ title: "Escribir tests" });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ title: "Escribir tests", completed: false });
  });

  it("rechaza una tarea sin título", async () => {
    const res = await request(app).post("/api/tasks").send({ title: "" });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeDefined();
  });

  it("actualiza el estado completado de una tarea", async () => {
    const created = await request(app).post("/api/tasks").send({ title: "Marcar como hecha" });
    const res = await request(app)
      .patch(`/api/tasks/${created.body.id}`)
      .send({ completed: true });
    expect(res.status).toBe(200);
    expect(res.body.completed).toBe(true);
  });

  it("devuelve 404 al actualizar una tarea inexistente", async () => {
    const res = await request(app).patch("/api/tasks/999999").send({ completed: true });
    expect(res.status).toBe(404);
  });

  it("elimina una tarea existente", async () => {
    const created = await request(app).post("/api/tasks").send({ title: "Borrar esto" });
    const res = await request(app).delete(`/api/tasks/${created.body.id}`);
    expect(res.status).toBe(204);

    const list = await request(app).get("/api/tasks");
    expect(list.body).toHaveLength(0);
  });

  it("devuelve 404 al eliminar una tarea inexistente", async () => {
    const res = await request(app).delete("/api/tasks/999999");
    expect(res.status).toBe(404);
  });

  it("responde en /health", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
  });
});
