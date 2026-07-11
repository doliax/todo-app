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

describe("listing pagination", () => {
  it("returns a limited page and the matching total in a response header", async () => {
    const { agent } = await registerAndLogin(app);
    const zones = await agent.get("/api/zones");
    const zoneId = zones.body[0].id as number;

    for (const title of ["Piso uno", "Piso dos", "Piso tres"]) {
      await agent.post("/api/listings").send({
        zoneId,
        title,
        operation: "venta",
        price: 200_000,
        areaM2: 80,
        rooms: 2,
        bathrooms: 1,
      });
    }

    const page = await agent.get("/api/listings?limit=2&offset=0&sort=price");

    expect(page.status).toBe(200);
    expect(page.body).toHaveLength(2);
    expect(page.headers["x-total-count"]).toBe("3");
  });

  it("rejects zero as a price filter instead of silently applying an invalid value", async () => {
    const { agent } = await registerAndLogin(app);
    const response = await agent.get("/api/listings?minPrice=0");
    expect(response.status).toBe(400);
  });
});
