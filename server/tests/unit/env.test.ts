import { beforeEach, describe, expect, it, vi } from "vitest";

const originalEnv = { ...process.env };

describe("env", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv };
  });

  it("permite CORS_ORIGIN='*' y el COOKIE_SECRET por defecto fuera de producción", async () => {
    process.env.NODE_ENV = "development";
    delete process.env.CORS_ORIGIN;
    delete process.env.COOKIE_SECRET;

    const { env } = await import("../../src/config/env.js");
    expect(env.CORS_ORIGIN).toBe("*");
  });

  it("rechaza CORS_ORIGIN='*' en producción", async () => {
    process.env.NODE_ENV = "production";
    process.env.COOKIE_SECRET = "un-secreto-real-de-produccion-123";
    delete process.env.CORS_ORIGIN;

    await expect(import("../../src/config/env.js")).rejects.toThrow();
  });

  it("rechaza el COOKIE_SECRET de desarrollo en producción", async () => {
    process.env.NODE_ENV = "production";
    process.env.CORS_ORIGIN = "https://example.com";
    delete process.env.COOKIE_SECRET;

    await expect(import("../../src/config/env.js")).rejects.toThrow();
  });

  it("acepta una configuración de producción completa", async () => {
    process.env.NODE_ENV = "production";
    process.env.CORS_ORIGIN = "https://example.com";
    process.env.COOKIE_SECRET = "un-secreto-real-de-produccion-123";

    const { env } = await import("../../src/config/env.js");
    expect(env.NODE_ENV).toBe("production");
    expect(env.CORS_ORIGIN).toBe("https://example.com");
  });
});
