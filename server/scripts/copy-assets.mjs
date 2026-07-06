import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const src = join(root, "..", "src", "openapi", "openapi.yaml");
const destDir = join(root, "..", "dist", "openapi");

mkdirSync(destDir, { recursive: true });
copyFileSync(src, join(destDir, "openapi.yaml"));
console.log("Assets copiados a dist/openapi/openapi.yaml");
