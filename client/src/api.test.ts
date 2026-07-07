import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "./api";

describe("api", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("parses a successful JSON response", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ id: 1, email: "a@b.com", displayName: "A" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const user = await api.auth.me();
    expect(user).toEqual({ id: 1, email: "a@b.com", displayName: "A" });
  });

  it("returns undefined for a 204 response", async () => {
    vi.mocked(fetch).mockResolvedValue(new Response(null, { status: 204 }));
    await expect(api.auth.logout()).resolves.toBeUndefined();
  });

  it("throws ApiError with the server message on failure", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ error: "Credenciales inválidas" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await expect(api.auth.login("a@b.com", "bad")).rejects.toThrow(ApiError);
  });

  it("consulta el estado de las integraciones", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ airtable: { configured: true } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const status = await api.integrations.status();
    expect(status.airtable.configured).toBe(true);
    expect(fetch).toHaveBeenCalledWith(
      "/api/integrations",
      expect.objectContaining({ credentials: "include" }),
    );
  });

  it("exporta un proyecto a Airtable con POST", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ exported: 3 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const result = await api.integrations.exportToAirtable(7);
    expect(result).toEqual({ exported: 3 });
    expect(fetch).toHaveBeenCalledWith(
      "/api/integrations/airtable/projects/7/export",
      expect.objectContaining({ method: "POST", credentials: "include" }),
    );
  });

  it("sends credentials and a JSON body on tasks.create", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ id: 1, title: "Test", completed: false }), {
        status: 201,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await api.tasks.create(5, "Test");

    expect(fetch).toHaveBeenCalledWith(
      "/api/tasks",
      expect.objectContaining({
        method: "POST",
        credentials: "include",
        body: JSON.stringify({ projectId: 5, title: "Test" }),
      }),
    );
  });
});
