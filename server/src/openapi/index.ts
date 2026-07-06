import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const currentDir = dirname(fileURLToPath(import.meta.url));

export function loadOpenApiDocument(): Record<string, unknown> {
  const filePath = join(currentDir, "openapi.yaml");
  const raw = readFileSync(filePath, "utf-8");
  return parse(raw) as Record<string, unknown>;
}
