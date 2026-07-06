---
name: run-todo-app
description: Build, run, and drive the todo-app monorepo (Express + SQLite API, Vite/TS frontend). Use when asked to start todo-app, build it, run its tests, screenshot its UI, or verify a change works end to end.
---

Todo-app is a two-workspace monorepo (`server/` API, `client/` frontend built into `server/public/`) served as a single Express process. It's a multi-user, multi-project task manager: session-based auth, per-user projects, and tasks with priority/due date/tags/subtasks/search/sort. The frontend is Preact + htm (not vanilla DOM manipulation), with a login/register screen and a sidebar/dashboard layout. Drive it with `.claude/skills/run-todo-app/driver.mjs` — it builds the app, launches the server on an isolated port with an in-memory database, exercises every API endpoint over real HTTP (auth, projects, tasks with all extended fields, subtasks, tag/search/sort filters), then drives the actual browser UI with Playwright (register, add/detail-edit/complete/delete a task, create/switch projects) and saves screenshots. All paths below are relative to the repo root.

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

This does the full cycle: `npm run build` → spawn `node server/dist/server.js` on port `4310` with `DB_PATH=:memory:` → poll `/health` until ready → register a throwaway user via `fetch` and hit every `/api/tasks`/`/api/projects`/`/api/tasks/:taskId/subtasks` endpoint using that session's cookie (create, reject-invalid, complete, 404-on-unknown, delete, tag/priority/dueDate/sort filters) → open the real page in headless Chromium: register through the actual login/register form, add a task, open its detail panel to set priority/due date/tags, exercise the search filter, complete and delete it, then create and switch between projects via the sidebar — screenshotting each step → kill the server → print a pass/fail summary and exit `0`/`1`.

Pass `--skip-build` to reuse the existing `server/dist`/`server/public` (faster iteration when you only changed test expectations, not app code). Pass `--port <n>` to use a different port.

```bash
node .claude/skills/run-todo-app/driver.mjs --skip-build --port 4321
```

Screenshots land in `.claude/skills/run-todo-app/screenshots/`:

| file | shows |
|---|---|
| `01-login.png` | login screen on first load |
| `02-logged-in.png` | task app right after registering through the real form |
| `03-after-add.png` | task added through the real `<form>` submit |
| `03b-task-detail.png` | detail panel open, priority/due date/tag set |
| `03c-detail-applied.png` | task row showing the priority badge, due date, and tag chip |
| `04-completed.png` | task checked, strikethrough applied |
| `05-after-delete.png` | task removed after clicking the delete button |
| `06-project-created.png` | new project created and selected via the sidebar form |
| `07-project-switched.png` | active project switched back via the sidebar |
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
npm test               # server + client tests (vitest), both workspaces
npm run test:coverage  # server only, with coverage report
```

Test counts grow with each phase of the ongoing rewrite — check the `vitest run` summary rather than a hardcoded number. All server tests use `DB_PATH=:memory:` via `server/tests/setup.ts`, so they never touch a real file. Client tests (`client/src/**/*.test.ts`, colocated with the code they cover) run under `jsdom` via `client/vitest.config.ts`, using `@testing-library/preact` for component tests.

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
- **`ExperimentalWarning: SQLite is an experimental feature`** printed on every server start: expected, harmless, comes from Node itself for `node:sqlite`. Not a driver bug.
- **Cross-user access must 404, not 403.** Every service (`taskService`, `projectService`, `subtaskService`, `tagService`) resolves the real ownership chain (task → project → user) and throws `NotFoundError` rather than a 403 when the resolved owner doesn't match `req.user.id`, so a cross-tenant probe can't distinguish "doesn't exist" from "exists but isn't yours." If you add a new resource, follow the same pattern rather than introducing a 403 path.
