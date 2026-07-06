import type { Express } from "express";
import { beforeEach, describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { getDb } from "../../src/db/index.js";
import { resetDb } from "../helpers/resetDb.js";

let app: Express;

beforeEach(() => {
  resetDb();
  app = createApp();
});

describe("API /api/auth", () => {
  it("registra un usuario nuevo y devuelve una cookie de sesión", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@example.com", password: "supersecreta", displayName: "Ana" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ email: "ana@example.com", displayName: "Ana" });
    expect(res.body.passwordHash).toBeUndefined();
    expect(res.headers["set-cookie"]?.[0]).toMatch(/sid=/);
  });

  it("rechaza un registro con email duplicado", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@example.com", password: "supersecreta", displayName: "Ana" });

    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@example.com", password: "otraclave1", displayName: "Ana 2" });

    expect(res.status).toBe(409);
  });

  it("rechaza un registro con contraseña demasiado corta", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ email: "corto@example.com", password: "123", displayName: "Corto" });

    expect(res.status).toBe(400);
  });

  it("permite iniciar sesión con credenciales válidas", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@example.com", password: "supersecreta", displayName: "Ana" });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "ana@example.com", password: "supersecreta" });

    expect(res.status).toBe(200);
    expect(res.body.email).toBe("ana@example.com");
  });

  it("rechaza credenciales inválidas", async () => {
    await request(app)
      .post("/api/auth/register")
      .send({ email: "ana@example.com", password: "supersecreta", displayName: "Ana" });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "ana@example.com", password: "incorrecta" });

    expect(res.status).toBe(401);
  });

  it("devuelve el usuario autenticado en /me usando la cookie de sesión", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/auth/register")
      .send({ email: "ana@example.com", password: "supersecreta", displayName: "Ana" });

    const res = await agent.get("/api/auth/me");
    expect(res.status).toBe(200);
    expect(res.body.email).toBe("ana@example.com");
  });

  it("devuelve 401 en /me sin sesión", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);
  });

  it("cierra sesión y revoca la cookie", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/auth/register")
      .send({ email: "ana@example.com", password: "supersecreta", displayName: "Ana" });

    const logoutRes = await agent.post("/api/auth/logout");
    expect(logoutRes.status).toBe(204);

    const meRes = await agent.get("/api/auth/me");
    expect(meRes.status).toBe(401);
  });

  it("rechaza y elimina una sesión expirada", async () => {
    const agent = request.agent(app);
    await agent
      .post("/api/auth/register")
      .send({ email: "ana@example.com", password: "supersecreta", displayName: "Ana" });

    // Simulate the session's TTL having elapsed by rewriting its expiry
    // directly, instead of waiting out a multi-day SESSION_TTL_MS in a test.
    getDb().exec("UPDATE sessions SET expires_at = '2000-01-01T00:00:00.000Z'");

    const res = await agent.get("/api/auth/me");
    expect(res.status).toBe(401);

    const remaining = getDb().prepare("SELECT COUNT(*) as count FROM sessions").get() as {
      count: number;
    };
    expect(remaining.count).toBe(0);
  });
});
