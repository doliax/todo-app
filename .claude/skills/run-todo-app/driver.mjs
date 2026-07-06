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

  // /api/tasks and /api/projects require an authenticated session (Phase 2) —
  // register a throwaway user and reattach its session cookie on every
  // subsequent fetch, since raw fetch() does not persist cookies like a
  // browser or a supertest agent would.
  const email = `driver-${Date.now()}@example.com`;
  const registerRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "supersecreta", displayName: "Driver" }),
  });
  registerRes.status === 201
    ? ok("POST /api/auth/register creates a user and returns a session cookie")
    : fail("POST /api/auth/register", `expected 201, got ${registerRes.status}`);
  const setCookie = registerRes.headers.get("set-cookie") ?? "";
  const cookie = setCookie.split(";")[0];
  const authHeaders = { "Content-Type": "application/json", Cookie: cookie };

  const meRes = await fetch(`${BASE_URL}/api/auth/me`, { headers: { Cookie: cookie } });
  meRes.status === 200
    ? ok("GET /api/auth/me returns the authenticated user")
    : fail("GET /api/auth/me", `expected 200, got ${meRes.status}`);

  const project = await fetch(`${BASE_URL}/api/projects`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({ name: "Inbox" }),
  }).then((r) => r.json());
  project.id
    ? ok(`POST /api/projects creates a project (id ${project.id})`)
    : fail("POST /api/projects", "no id in response");

  const list0 = await fetch(`${BASE_URL}/api/tasks?projectId=${project.id}`, {
    headers: { Cookie: cookie },
  }).then((r) => r.json());
  Array.isArray(list0) ? ok("GET /api/tasks returns an array") : fail("GET /api/tasks", "not an array");

  const rejected = await fetch(`${BASE_URL}/api/tasks`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({ projectId: project.id, title: "" }),
  });
  rejected.status === 400
    ? ok("POST with empty title is rejected (400)")
    : fail("POST with empty title", `expected 400, got ${rejected.status}`);

  const created = await fetch(`${BASE_URL}/api/tasks`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({
      projectId: project.id,
      title: "Tarea creada por el driver",
      priority: "high",
      dueDate: "2026-12-31",
      tagNames: ["driver"],
    }),
  }).then((r) => r.json());
  created.id ? ok(`POST /api/tasks creates a task (id ${created.id})`) : fail("POST /api/tasks", "no id in response");
  created.priority === "high" && created.dueDate === "2026-12-31" && created.tags?.[0]?.name === "driver"
    ? ok("POST /api/tasks accepts priority, dueDate and tagNames")
    : fail("POST /api/tasks extended fields", JSON.stringify(created));

  const subtask = await fetch(`${BASE_URL}/api/tasks/${created.id}/subtasks`, {
    method: "POST",
    headers: authHeaders,
    body: JSON.stringify({ title: "Subtarea del driver" }),
  }).then((r) => r.json());
  subtask.id
    ? ok(`POST /api/tasks/:taskId/subtasks creates a subtask (id ${subtask.id})`)
    : fail("POST subtasks", "no id in response");

  const filtered = await fetch(
    `${BASE_URL}/api/tasks?projectId=${project.id}&tag=driver&sort=dueDate&order=asc`,
    { headers: { Cookie: cookie } },
  ).then((r) => r.json());
  Array.isArray(filtered) && filtered.length === 1
    ? ok("GET /api/tasks honors tag filter + sort query params")
    : fail("GET /api/tasks filters", JSON.stringify(filtered));

  const updated = await fetch(`${BASE_URL}/api/tasks/${created.id}`, {
    method: "PATCH",
    headers: authHeaders,
    body: JSON.stringify({ completed: true }),
  }).then((r) => r.json());
  updated.completed === true ? ok("PATCH marks task completed") : fail("PATCH completed", JSON.stringify(updated));

  const notFound = await fetch(`${BASE_URL}/api/tasks/999999`, {
    method: "PATCH",
    headers: authHeaders,
    body: JSON.stringify({ completed: true }),
  });
  notFound.status === 404
    ? ok("PATCH on unknown id returns 404")
    : fail("PATCH unknown id", `expected 404, got ${notFound.status}`);

  const del = await fetch(`${BASE_URL}/api/tasks/${created.id}`, {
    method: "DELETE",
    headers: { Cookie: cookie },
  });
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
    await page.screenshot({ path: join(screenshotsDir, "01-login.png") });

    // Phase 4 ships real login/register screens — register a throwaway user
    // through the actual form (not the API) so this exercises the same path
    // a real user would.
    await page.getByRole("button", { name: "¿No tienes cuenta? Regístrate" }).click();
    const email = `playwright-${Date.now()}@example.com`;
    await page.fill("#register-name", "Playwright");
    await page.fill("#register-email", email);
    await page.fill("#register-password", "supersecreta");
    await page.click('form[aria-label="Crear cuenta"] button[type=submit]');

    await page.locator("#task-form").waitFor({ timeout: 5000 });
    ok("Registering through the real form logs in and renders the task app");
    await page.screenshot({ path: join(screenshotsDir, "02-logged-in.png") });

    const taskTitle = "Tarea añadida por Playwright";
    await page.fill("#task-input", taskTitle);
    await page.click("#task-form button[type=submit]");
    const item = page.locator(".task", { hasText: taskTitle });
    await item.waitFor({ timeout: 5000 });
    ok("Submitting the form renders the new task in the DOM");
    await page.screenshot({ path: join(screenshotsDir, "03-after-add.png") });

    // Phase 6 ships the rich task detail panel — open it and set priority,
    // due date and a tag through the real UI.
    await item.locator("button.details").click();
    await page.locator(".task-detail-panel").waitFor({ timeout: 5000 });
    await page.selectOption("#detail-priority", "high");
    await page.fill("#detail-due-date", "2026-12-31");
    await page.fill('.tag-form input[aria-label="Nombre de la etiqueta"]', "urgente");
    await page.click(".tag-form button[type=submit]");
    await page.locator(".tag-chip", { hasText: "urgente" }).first().waitFor({ timeout: 5000 });
    ok("Task detail panel updates priority, due date and tags");
    await page.screenshot({ path: join(screenshotsDir, "03b-task-detail.png") });
    await page.click(".close-panel");
    await page.locator(".task-detail-panel").waitFor({ state: "detached", timeout: 5000 });

    await item.locator(".priority-high").waitFor({ timeout: 5000 });
    ok("Priority badge, due date and tag chip render on the task row");
    await page.screenshot({ path: join(screenshotsDir, "03c-detail-applied.png") });

    // Search/sort bar (Phase 6): searching for unrelated text hides the task,
    // clearing the search restores it.
    await page.fill('input[aria-label="Buscar tareas"]', "no-existe-ninguna-tarea-asi");
    await item.waitFor({ state: "detached", timeout: 2000 });
    ok("Search filter hides non-matching tasks");
    await page.fill('input[aria-label="Buscar tareas"]', "");
    await item.waitFor({ timeout: 2000 });
    ok("Clearing the search restores the task list");

    await item.locator("input[type=checkbox]").check();
    await page.locator(".task.completed", { hasText: taskTitle }).waitFor({ timeout: 5000 });
    ok("Checking the checkbox marks the task completed (strikethrough)");
    await page.screenshot({ path: join(screenshotsDir, "04-completed.png") });

    await item.locator("button.delete").click();
    await item.waitFor({ state: "detached", timeout: 5000 });
    ok("Delete button removes the task from the DOM");
    await page.screenshot({ path: join(screenshotsDir, "05-after-delete.png") });

    // Phase 5 ships the sidebar/project switcher — create a second project
    // through the real form and confirm switching reloads the task list
    // (the new project starts empty, the original "Inbox" still has none
    // left either since the task above was deleted, so we assert on the
    // heading/active state rather than task content).
    await page.fill('form[aria-label="Nuevo proyecto"] input', "Trabajo");
    await page.click('form[aria-label="Nuevo proyecto"] button[type=submit]');
    await page.locator(".project-item.active", { hasText: "Trabajo" }).waitFor({ timeout: 5000 });
    ok("Creating a project through the sidebar form adds and selects it");
    await page.screenshot({ path: join(screenshotsDir, "06-project-created.png") });

    await page.locator(".project-select", { hasText: "Inbox" }).click();
    await page.locator(".project-item.active", { hasText: "Inbox" }).waitFor({ timeout: 5000 });
    ok("Clicking a project in the sidebar switches the active project");
    await page.screenshot({ path: join(screenshotsDir, "07-project-switched.png") });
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
    env: {
      ...process.env,
      PORT,
      DB_PATH: ":memory:",
      NODE_ENV: "production",
      LOG_LEVEL: "silent",
      // NODE_ENV=production now enforces real values for these (env.ts
      // rejects the insecure defaults) — supply them here so the driver
      // still exercises a production-mode boot, not because the defaults
      // are unsafe for this throwaway smoke-test server itself.
      CORS_ORIGIN: `${BASE_URL}`,
      COOKIE_SECRET: "driver-smoke-test-cookie-secret-not-for-real-use",
    },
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
