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

describe("API /api/zones", () => {
  it("rechaza el acceso sin autenticación", async () => {
    const res = await request(app).get("/api/zones");
    expect(res.status).toBe(401);
  });

  it("lista las zonas sembradas de València con sus precios de referencia", async () => {
    const { agent } = await registerAndLogin(app);

    const res = await agent.get("/api/zones");
    expect(res.status).toBe(200);
    expect(res.body.length).toBe(16);

    const russafa = res.body.find((z: { slug: string }) => z.slug === "russafa");
    expect(russafa).toMatchObject({
      name: "Russafa",
      district: "L'Eixample",
      listingCount: 0,
      reviewCount: 0,
      avgRating: null,
    });
    expect(russafa.saleRefPriceM2).toBeGreaterThan(0);
    expect(russafa.rentRefPriceM2).toBeGreaterThan(0);
  });

  it("devuelve el detalle de zona con estadísticas de mercado vacías al inicio", async () => {
    const { agent } = await registerAndLogin(app);
    const zones = await agent.get("/api/zones");
    const zone = zones.body[0];

    const res = await agent.get(`/api/zones/${zone.id}`);
    expect(res.status).toBe(200);
    expect(res.body.market).toEqual({ venta: null, alquiler: null });
  });

  it("incorpora el precio medio real al detalle cuando hay anuncios", async () => {
    const { agent } = await registerAndLogin(app);
    const zones = await agent.get("/api/zones");
    const zone = zones.body[0];

    await agent.post("/api/listings").send({
      zoneId: zone.id,
      title: "Piso de prueba",
      operation: "venta",
      price: 200_000,
      areaM2: 100,
      rooms: 3,
      bathrooms: 1,
    });

    const res = await agent.get(`/api/zones/${zone.id}`);
    expect(res.body.market.venta).toEqual({ count: 1, avgPricePerM2: 2000 });
    expect(res.body.market.alquiler).toBeNull();
    expect(res.body.listingCount).toBe(1);
  });

  it("devuelve 404 para una zona inexistente", async () => {
    const { agent } = await registerAndLogin(app);
    const res = await agent.get("/api/zones/9999");
    expect(res.status).toBe(404);
  });
});

describe("API /api/zones/:id/reviews", () => {
  async function zoneId(agent: Awaited<ReturnType<typeof registerAndLogin>>["agent"]) {
    const zones = await agent.get("/api/zones");
    return zones.body[0].id as number;
  }

  it("crea una opinión y la devuelve con el nombre del autor", async () => {
    const { agent } = await registerAndLogin(app, { displayName: "Ana" });
    const id = await zoneId(agent);

    const res = await agent
      .post(`/api/zones/${id}/reviews`)
      .send({ rating: 4, comment: "Barrio muy tranquilo" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ rating: 4, comment: "Barrio muy tranquilo", authorName: "Ana" });
    expect(res.body).not.toHaveProperty("email");
  });

  it("lista las opiniones de la zona", async () => {
    const { agent } = await registerAndLogin(app);
    const id = await zoneId(agent);
    await agent.post(`/api/zones/${id}/reviews`).send({ rating: 5, comment: "Me encanta" });

    const res = await agent.get(`/api/zones/${id}/reviews`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  it("rechaza una segunda opinión del mismo usuario con 409", async () => {
    const { agent } = await registerAndLogin(app);
    const id = await zoneId(agent);
    await agent.post(`/api/zones/${id}/reviews`).send({ rating: 5, comment: "Primera" });

    const res = await agent.post(`/api/zones/${id}/reviews`).send({ rating: 1, comment: "Segunda" });
    expect(res.status).toBe(409);
  });

  it("permite opiniones de usuarios distintos y agrega la media en el listado de zonas", async () => {
    const { agent: agentA } = await registerAndLogin(app);
    const id = await zoneId(agentA);
    await agentA.post(`/api/zones/${id}/reviews`).send({ rating: 5, comment: "Genial" });

    const { agent: agentB } = await registerAndLogin(app);
    const res = await agentB.post(`/api/zones/${id}/reviews`).send({ rating: 2, comment: "Ruidoso" });
    expect(res.status).toBe(201);

    const zones = await agentB.get("/api/zones");
    const zone = zones.body.find((z: { id: number }) => z.id === id);
    expect(zone.reviewCount).toBe(2);
    expect(zone.avgRating).toBe(3.5);
  });

  it("rechaza una valoración fuera de rango", async () => {
    const { agent } = await registerAndLogin(app);
    const id = await zoneId(agent);

    const res = await agent.post(`/api/zones/${id}/reviews`).send({ rating: 6, comment: "Imposible" });
    expect(res.status).toBe(400);
  });

  it("devuelve 404 al opinar sobre una zona inexistente", async () => {
    const { agent } = await registerAndLogin(app);
    const res = await agent.post("/api/zones/9999/reviews").send({ rating: 3, comment: "¿Dónde?" });
    expect(res.status).toBe(404);
  });
});
