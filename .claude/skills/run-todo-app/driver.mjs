// Agent driver for the todo-app monorepo. Not part of the product — this is
// the harness the run-todo-app skill uses to build, launch, and exercise the
// real running app (API + browser UI) end to end.
//
// Usage (from repo root):
//   node .claude/skills/run-todo-app/driver.mjs [--skip-build] [--port 4310]
//
// Exits 0 if every check passes, 1 otherwise. Screenshots land in
// .claude/skills/run-todo-app/screenshots/.

import { spawn } from "node:child_process";
import { mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";

const skillDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(skillDir, "..", "..", "..");
const screenshotsDir = join(skillDir, "screenshots");

const args = process.argv.slice(2);
const skipBuild = args.includes("--skip-build");
const portFlagIndex = args.indexOf("--port");
const PORT = portFlagIndex !== -1 ? args[portFlagIndex + 1] : "4310";
const BASE_URL = `http://localhost:${PORT}`;

let failures = 0;

function log(msg) {
  console.log(msg);
}

function ok(label) {
  log(`  ✓ ${label}`);
}

function fail(label, detail) {
  failures++;
  log(`  ✗ ${label}${detail ? ` — ${detail}` : ""}`);
}

function run(cmd, cmdArgs, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, cmdArgs, {
      stdio: "inherit",
      shell: process.platform === "win32",
      ...opts,
    });
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${cmdArgs.join(" ")} exited with code ${code}`));
    });
    child.on("error", reject);
  });
}

async function waitForHealth(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/health`);
      if (res.ok) return true;
    } catch {
      // server not up yet
    }
    await sleep(300);
  }
  return false;
}

async function apiSmokeTest() {
  log("\n[API] curl-equivalent smoke test against the real server");

  const list0 = await fetch(`${BASE_URL}/api/tasks`).then((r) => r.json());
  Array.isArray(list0) ? ok("GET /api/tasks returns an array") : fail("GET /api/tasks", "not an array");

  const rejected = await fetch(`${BASE_URL}/api/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "" }),
  });
  rejected.status === 400
    ? ok("POST with empty title is rejected (400)")
    : fail("POST with empty title", `expected 400, got ${rejected.status}`);

  const created = await fetch(`${BASE_URL}/api/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: "Tarea creada por el driver" }),
  }).then((r) => r.json());
  created.id ? ok(`POST /api/tasks creates a task (id ${created.id})`) : fail("POST /api/tasks", "no id in response");

  const updated = await fetch(`${BASE_URL}/api/tasks/${created.id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ completed: true }),
  }).then((r) => r.json());
  updated.completed === true ? ok("PATCH marks task completed") : fail("PATCH completed", JSON.stringify(updated));

  const notFound = await fetch(`${BASE_URL}/api/tasks/999999`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ completed: true }),
  });
  notFound.status === 404
    ? ok("PATCH on unknown id returns 404")
    : fail("PATCH unknown id", `expected 404, got ${notFound.status}`);

  const del = await fetch(`${BASE_URL}/api/tasks/${created.id}`, { method: "DELETE" });
  del.status === 204 ? ok("DELETE removes the task (204)") : fail("DELETE task", `expected 204, got ${del.status}`);

  return created.id;
}

async function browserSmokeTest() {
  log("\n[Browser] driving the real UI with Playwright/Chromium");
  mkdirSync(screenshotsDir, { recursive: true });

  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 480, height: 720 } });

  try {
    await page.goto(BASE_URL, { waitUntil: "networkidle" });
    const title = await page.title();
    title.includes("Tareas") ? ok(`Page loads, title = "${title}"`) : fail("Page title", title);
    await page.screenshot({ path: join(screenshotsDir, "01-initial.png") });

    const taskTitle = "Tarea añadida por Playwright";
    await page.fill("#task-input", taskTitle);
    await page.click("#task-form button[type=submit]");
    const item = page.locator(".task", { hasText: taskTitle });
    await item.waitFor({ timeout: 5000 });
    ok("Submitting the form renders the new task in the DOM");
    await page.screenshot({ path: join(screenshotsDir, "02-after-add.png") });

    await item.locator("input[type=checkbox]").check();
    await page.locator(".task.completed", { hasText: taskTitle }).waitFor({ timeout: 5000 });
    ok("Checking the checkbox marks the task completed (strikethrough)");
    await page.screenshot({ path: join(screenshotsDir, "03-completed.png") });

    await item.locator("button.delete").click();
    await item.waitFor({ state: "detached", timeout: 5000 });
    ok("Delete button removes the task from the DOM");
    await page.screenshot({ path: join(screenshotsDir, "04-after-delete.png") });
  } catch (err) {
    fail("Browser flow", err instanceof Error ? err.message : String(err));
    await page.screenshot({ path: join(screenshotsDir, "FAILURE.png") }).catch(() => {});
  } finally {
    await browser.close();
  }
}

async function main() {
  if (!skipBuild) {
    log(`[Build] npm run build (repo root: ${repoRoot})`);
    await run("npm", ["run", "build"], { cwd: repoRoot });
  } else {
    log("[Build] skipped (--skip-build)");
  }

  const distEntry = join(repoRoot, "server", "dist", "server.js");
  if (!existsSync(distEntry)) {
    throw new Error(`Expected build output at ${distEntry} — run without --skip-build first.`);
  }

  log(`\n[Server] starting on port ${PORT} (DB_PATH=:memory:)`);
  const server = spawn("node", [distEntry], {
    cwd: join(repoRoot, "server"),
    env: { ...process.env, PORT, DB_PATH: ":memory:", NODE_ENV: "production", LOG_LEVEL: "silent" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  let serverOutput = "";
  server.stdout.on("data", (d) => (serverOutput += d));
  server.stderr.on("data", (d) => (serverOutput += d));

  try {
    const healthy = await waitForHealth();
    if (!healthy) {
      throw new Error(`Server did not become healthy within timeout. Output so far:\n${serverOutput}`);
    }
    ok(`Server healthy at ${BASE_URL}/health`);

    await apiSmokeTest();
    await browserSmokeTest();
  } finally {
    server.kill();
  }

  log(`\n${failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`}`);
  log(`Screenshots: ${screenshotsDir}`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error("\nDriver crashed:", err);
  process.exit(1);
});
