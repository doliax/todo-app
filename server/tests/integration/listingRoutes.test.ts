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

type Agent = Awaited<ReturnType<typeof registerAndLogin>>["agent"];

interface ZoneBody {
  id: number;
  slug: string;
  saleRefPriceM2: number;
  rentRefPriceM2: number;
}

async function getZone(agent: Agent, slug = "russafa"): Promise<ZoneBody> {
  const zones = await agent.get("/api/zones");
  return zones.body.find((z: ZoneBody) => z.slug === slug) as ZoneBody;
}

function ventaListing(zoneId: number, overrides: Record<string, unknown> = {}) {
  return {
    zoneId,
    title: "Piso reformado con balcón",
    operation: "venta",
    price: 250_000,
    areaM2: 90,
    rooms: 3,
    bathrooms: 1,
    floor: 2,
    ...overrides,
  };
}

describe("API /api/listings", () => {
  it("rechaza el acceso sin autenticación", async () => {
    const res = await request(app).get("/api/listings");
    expect(res.status).toBe(401);
  });

  it("crea un anuncio y devuelve el análisis de precio frente a la zona", async () => {
    const { agent } = await registerAndLogin(app, { displayName: "Vendedora Ana" });
    const zone = await getZone(agent);

    // Precio elegido para quedar exactamente en la referencia de la zona.
    const res = await agent
      .post("/api/listings")
      .send(ventaListing(zone.id, { price: zone.saleRefPriceM2 * 80, areaM2: 80 }));

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      zoneName: "Russafa",
      operation: "venta",
      ownerName: "Vendedora Ana",
      analysis: {
        pricePerM2: zone.saleRefPriceM2,
        referencePriceM2: zone.saleRefPriceM2,
        deviationPct: 0,
        verdict: "en_mercado",
      },
    });
    expect(res.body).not.toHaveProperty("zoneSaleRefPriceM2");
    expect(JSON.stringify(res.body)).not.toContain("@example.com");
  });

  it("señala un anuncio muy por encima del precio de la zona", async () => {
    const { agent } = await registerAndLogin(app);
    const zone = await getZone(agent);

    const res = await agent
      .post("/api/listings")
      .send(ventaListing(zone.id, { price: zone.saleRefPriceM2 * 80 * 1.5, areaM2: 80 }));

    expect(res.body.analysis.verdict).toBe("muy_por_encima");
    expect(res.body.analysis.deviationPct).toBe(50);
  });

  it("usa la referencia de alquiler para anuncios de alquiler", async () => {
    const { agent } = await registerAndLogin(app);
    const zone = await getZone(agent);

    const res = await agent.post("/api/listings").send({
      zoneId: zone.id,
      title: "Alquiler junto al mercado",
      operation: "alquiler",
      price: Math.round(zone.rentRefPriceM2 * 70 * 0.8),
      areaM2: 70,
      rooms: 2,
      bathrooms: 1,
    });

    expect(res.status).toBe(201);
    expect(res.body.analysis.referencePriceM2).toBe(zone.rentRefPriceM2);
    expect(res.body.analysis.verdict).toBe("por_debajo");
  });

  it("rechaza datos inválidos (título vacío, precio negativo, operación desconocida)", async () => {
    const { agent } = await registerAndLogin(app);
    const zone = await getZone(agent);

    for (const bad of [
      ventaListing(zone.id, { title: "" }),
      ventaListing(zone.id, { price: -5 }),
      ventaListing(zone.id, { operation: "permuta" }),
      ventaListing(zone.id, { areaM2: 2 }),
    ]) {
      const res = await agent.post("/api/listings").send(bad);
      expect(res.status).toBe(400);
    }
  });

  it("devuelve 404 al publicar en una zona inexistente", async () => {
    const { agent } = await registerAndLogin(app);
    const res = await agent.post("/api/listings").send(ventaListing(9999));
    expect(res.status).toBe(404);
  });

  it("filtra por zona, operación, precio y habitaciones", async () => {
    const { agent } = await registerAndLogin(app);
    const russafa = await getZone(agent, "russafa");
    const carmen = await getZone(agent, "el-carmen");

    await agent.post("/api/listings").send(ventaListing(russafa.id, { title: "Venta Russafa" }));
    await agent.post("/api/listings").send(
      ventaListing(carmen.id, { title: "Venta Carmen", price: 400_000, rooms: 4 }),
    );
    await agent.post("/api/listings").send({
      zoneId: russafa.id,
      title: "Alquiler Russafa",
      operation: "alquiler",
      price: 1100,
      areaM2: 75,
      rooms: 2,
      bathrooms: 1,
    });

    const byZone = await agent.get(`/api/listings?zoneId=${russafa.id}`);
    expect(byZone.body).toHaveLength(2);

    const rentals = await agent.get("/api/listings?operation=alquiler");
    expect(rentals.body).toHaveLength(1);
    expect(rentals.body[0].title).toBe("Alquiler Russafa");

    const expensive = await agent.get("/api/listings?operation=venta&minPrice=300000");
    expect(expensive.body).toHaveLength(1);
    expect(expensive.body[0].title).toBe("Venta Carmen");

    const bigOnes = await agent.get("/api/listings?minRooms=4");
    expect(bigOnes.body).toHaveLength(1);

    const search = await agent.get("/api/listings?q=Carmen");
    expect(search.body).toHaveLength(1);
  });

  it("ordena por precio ascendente", async () => {
    const { agent } = await registerAndLogin(app);
    const zone = await getZone(agent);
    await agent.post("/api/listings").send(ventaListing(zone.id, { title: "Caro", price: 500_000 }));
    await agent.post("/api/listings").send(ventaListing(zone.id, { title: "Barato", price: 150_000 }));

    const res = await agent.get("/api/listings?sort=price&order=asc");
    expect(res.body.map((l: { title: string }) => l.title)).toEqual(["Barato", "Caro"]);
  });

  it("rechaza parámetros de ordenación desconocidos", async () => {
    const { agent } = await registerAndLogin(app);
    const res = await agent.get("/api/listings?sort=evil");
    expect(res.status).toBe(400);
  });

  it("mine=true devuelve solo los anuncios del usuario autenticado", async () => {
    const { agent: agentA } = await registerAndLogin(app);
    const zone = await getZone(agentA);
    await agentA.post("/api/listings").send(ventaListing(zone.id, { title: "Piso de A" }));

    const { agent: agentB } = await registerAndLogin(app);
    await agentB.post("/api/listings").send(ventaListing(zone.id, { title: "Piso de B" }));

    const mine = await agentB.get("/api/listings?mine=true");
    expect(mine.status).toBe(200);
    expect(mine.body).toHaveLength(1);
    expect(mine.body[0].title).toBe("Piso de B");

    const all = await agentB.get("/api/listings");
    expect(all.body).toHaveLength(2);

    const invalid = await agentB.get("/api/listings?mine=yes");
    expect(invalid.status).toBe(400);
  });

  it("permite leer anuncios de otros usuarios (es un buscador)", async () => {
    const { agent: agentA } = await registerAndLogin(app);
    const zone = await getZone(agentA);
    const created = await agentA.post("/api/listings").send(ventaListing(zone.id));

    const { agent: agentB } = await registerAndLogin(app);
    const res = await agentB.get(`/api/listings/${created.body.id}`);
    expect(res.status).toBe(200);
  });

  it("devuelve 404 uniforme al modificar o eliminar el anuncio de otro usuario", async () => {
    const { agent: agentA } = await registerAndLogin(app);
    const zone = await getZone(agentA);
    const created = await agentA.post("/api/listings").send(ventaListing(zone.id));

    const { agent: agentB } = await registerAndLogin(app);
    const patch = await agentB.patch(`/api/listings/${created.body.id}`).send({ price: 1 });
    expect(patch.status).toBe(404);

    const del = await agentB.delete(`/api/listings/${created.body.id}`);
    expect(del.status).toBe(404);
  });

  it("actualiza un anuncio propio y recalcula el veredicto", async () => {
    const { agent } = await registerAndLogin(app);
    const zone = await getZone(agent);
    const created = await agent
      .post("/api/listings")
      .send(ventaListing(zone.id, { price: zone.saleRefPriceM2 * 90, areaM2: 90 }));
    expect(created.body.analysis.verdict).toBe("en_mercado");

    const res = await agent
      .patch(`/api/listings/${created.body.id}`)
      .send({ price: zone.saleRefPriceM2 * 90 * 2 });
    expect(res.status).toBe(200);
    expect(res.body.analysis.verdict).toBe("muy_por_encima");
  });

  it("elimina un anuncio propio", async () => {
    const { agent } = await registerAndLogin(app);
    const zone = await getZone(agent);
    const created = await agent.post("/api/listings").send(ventaListing(zone.id));

    const res = await agent.delete(`/api/listings/${created.body.id}`);
    expect(res.status).toBe(204);

    const list = await agent.get("/api/listings");
    expect(list.body).toHaveLength(0);
  });
});
