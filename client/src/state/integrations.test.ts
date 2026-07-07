import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../api";
import { airtableConfigured, loadIntegrations } from "./integrations";

vi.mock("../api", () => ({
  api: {
    integrations: {
      status: vi.fn(),
    },
  },
}));

describe("state/integrations", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    airtableConfigured.value = false;
  });

  it("marca la integración como configurada según el servidor", async () => {
    vi.mocked(api.integrations.status).mockResolvedValue({ airtable: { configured: true } });

    await loadIntegrations();

    expect(airtableConfigured.value).toBe(true);
  });

  it("oculta la integración si el estado no se puede consultar", async () => {
    airtableConfigured.value = true;
    vi.mocked(api.integrations.status).mockRejectedValue(new Error("network down"));

    await loadIntegrations();

    expect(airtableConfigured.value).toBe(false);
  });
});
