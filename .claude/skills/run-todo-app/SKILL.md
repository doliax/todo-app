---
name: run-todo-app
description: Build, run, and drive the todo-app monorepo (Express + SQLite API, Vite/TS frontend). Use when asked to start todo-app, build it, run its tests, screenshot its UI, or verify a change works end to end.
---

Todo-app is a two-workspace monorepo (`server/` API, `client/` frontend built into `server/public/`) served as a single Express process. Drive it with `.claude/skills/run-todo-app/driver.mjs` — it builds the app, launches the server on an isolated port with an in-memory database, exercises every API endpoint over real HTTP, then drives the actual browser UI with Playwright (add/complete/delete a task) and saves screenshots. All paths below are relative to the repo root.

## Prerequisites

Node.js ≥ 22.5 (the server uses the built-in `node:sqlite` module). Nothing else — no system packages needed on Windows or Linux.

The driver needs Playwright + a Chromium binary, installed once inside the skill directory (kept separate from the app's own dependencies since this is agent tooling, not product code):

```bash
cd .claude/skills/run-todo-app
npm install                        # installs the `playwright` npm package
npx --yes playwright install chromium   # downloads the browser binary (~300 MB, one-time)
cd ../../..
```

## Setup

```bash
npm install   # installs server + client workspaces from the repo root
```

No env vars are required — `server/src/config/env.ts` provides defaults for everything (see README.md for the full list). The driver overrides `PORT` and `DB_PATH` itself (see below).

## Build

```bash
npm run build   # tsc for server, vite build for client -> output lands in server/public/
```

## Run (agent path)

```bash
node .claude/skills/run-todo-app/driver.mjs
```

This does the full cycle: `npm run build` → spawn `node server/dist/server.js` on port `4310` with `DB_PATH=:memory:` → poll `/health` until ready → hit every `/api/tasks` endpoint with `fetch` (create, reject-invalid, complete, 404-on-unknown, delete) → open the real page in headless Chromium, type into the form, submit, check the checkbox, delete the task, screenshotting after each step → kill the server → print a pass/fail summary and exit `0`/`1`.

Pass `--skip-build` to reuse the existing `server/dist`/`server/public` (faster iteration when you only changed test expectations, not app code). Pass `--port <n>` to use a different port.

```bash
node .claude/skills/run-todo-app/driver.mjs --skip-build --port 4321
```

Screenshots land in `.claude/skills/run-todo-app/screenshots/`:

| file | shows |
|---|---|
| `01-initial.png` | empty task list on first load |
| `02-after-add.png` | task added through the real `<form>` submit |
| `03-completed.png` | task checked, strikethrough applied, counter updated |
| `04-after-delete.png` | task removed after clicking the delete button |
| `FAILURE.png` | only written if the browser flow throws — last known page state |

No tmux/REPL is needed — this app has no long-lived interactive surface beyond the page itself, so a single linear script covers the whole flow. For a change that only touches `server/src/**`, you can skip the browser half of the story mentally, but the driver always runs both since it's cheap (~5s total).

## Run (human path)

```bash
npm start          # after `npm run build`; serves everything at http://localhost:3000
# or, for frontend hot-reload during development:
npm run dev:server # API on :3000
npm run dev:client # Vite dev server on :5173, proxies /api and /docs to :3000
```

Stop with Ctrl-C. `npm run dev:server`/`dev:client` leak a child `node` process if killed uncleanly (see Gotchas) — always check the port is free before the next run.

## Test

```bash
npm test               # server unit + integration tests (vitest), 14 tests
npm run test:coverage  # same, with coverage report
```

Expect `2 test files passed, 14 tests passed`. All server tests use `DB_PATH=:memory:` via `server/tests/setup.ts`, so they never touch a real file.

---

## Gotchas

- **`node:sqlite` breaks Vite/vitest's module resolution.** Vite doesn't recognize `node:sqlite` as a builtin (it's still experimental) and fails with `Failed to load url sqlite (resolved id: sqlite)`. Fixed in `server/src/db/index.ts` by loading it via `createRequire(import.meta.url)("node:sqlite")` instead of a static `import` — a dynamic `require()` bypasses Vite's static import analysis entirely. If you ever refactor that file back to a plain `import { DatabaseSync } from "node:sqlite"`, the integration tests will fail immediately with that exact error.
- **`server/tsconfig.json` vs `server/tsconfig.build.json`**: the base config has no `rootDir` and includes `tests/`, so `tsc --noEmit` (typecheck/lint) can see test files. The build uses `tsconfig.build.json` (`rootDir: src`, `include: ["src"]`) — using the base config for `npm run build` fails with `TS6059: File ... is not under 'rootDir'`.
- **The OpenAPI YAML doesn't get compiled by `tsc`.** `server/scripts/copy-assets.mjs` copies `src/openapi/openapi.yaml` into `dist/openapi/` after the TypeScript build. If `/docs` 404s after a build, check that script ran (it's chained in `server`'s `build` npm script with `&&`).
- **The client build writes directly into `server/public/`** (`client/vite.config.ts` → `outDir: "../server/public"`, `emptyOutDir: true`). Building the client wipes and regenerates that directory — don't put anything there by hand.

## Troubleshooting

- **`Error: listen EADDRINUSE: address already in use :::3000`** (or whatever port): a previous `npm run dev:server` / `npm start` / driver run left an orphaned `node` process holding the port — this happened repeatedly in development because `tsx watch` and backgrounded shells don't always die when their parent tool call ends. Find and kill it:
  ```bash
  netstat -ano | grep ":3000" | grep LISTENING
  taskkill //PID <pid> //F
  ```
  The driver defaults to port `4310` specifically to avoid colliding with a manually-run dev instance on `3000` — but if you run the driver twice concurrently, or something else is already listening on `4310`, `waitForHealth()` can report "healthy" against that *other* process instead of the one just spawned, making the smoke test pass without actually exercising your new build. If results look stale after a change, kill everything on the port first and rerun.
- **`npm test` fails with a `not ok` on the "actualiza una tarea existente" case**: check `server/src/repositories/taskRepository.ts`'s `update()` — the `Object.assign(target, source)` argument order matters (`Object.assign(existing, updates)`, not the reverse). Got this backwards once during development; the test catches it immediately (`false !== true` on `completed`).
- **`ExperimentalWarning: SQLite is an experimental feature`** printed on every server start: expected, harmless, comes from Node itself for `node:sqlite`. Not a driver bug.
