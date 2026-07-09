---
name: run-pisos-app
description: Build, run, and drive the pisos-valencia monorepo (Express + SQLite API, Vite/Preact frontend). Use when asked to start the app, build it, run its tests, screenshot its UI, or verify a change works end to end.
---

Pisos València is a two-workspace monorepo (`server/` API, `client/` frontend built into `server/public/`) served as a single Express process. It's a multi-user flat-search app for València: session-based auth, 16 seeded zones (barrios) with reference €/m² prices, user-published listings that get an automatic price verdict against their zone (`por_debajo` / `en_mercado` / `por_encima` / `muy_por_encima`), and per-zone reviews (one per user, 1–5 stars). The frontend is Preact + htm (not vanilla DOM manipulation), with a login/register screen, a zone sidebar, a filterable results list, a publish form, and a zone panel with prices + reviews. Drive it with `.claude/skills/run-pisos-app/driver.mjs` — it builds the app, launches the server on an isolated port with an in-memory database, exercises every API surface over real HTTP (auth, zones, listings with filters and price analysis, reviews incl. the one-per-user 409 and cross-user 404), then drives the actual browser UI with Playwright (register, pick a zone, publish a listing, filter, review the zone, delete the listing) and saves screenshots. All paths below are relative to the repo root.

## Prerequisites

Node.js ≥ 22.5 (the server uses the built-in `node:sqlite` module). Nothing else — no system packages needed on Windows or Linux.

The driver needs Playwright + a Chromium binary, installed once inside the skill directory (kept separate from the app's own dependencies since this is agent tooling, not product code):

```bash
cd .claude/skills/run-pisos-app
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
node .claude/skills/run-pisos-app/driver.mjs
```

This does the full cycle: `npm run build` → spawn `node server/dist/server.js` on port `4310` with `DB_PATH=:memory:` → poll `/health` until ready → register throwaway users via `fetch` and hit every `/api/zones`/`/api/listings`/`/api/reviews` endpoint using their session cookies (seeded-zone checks, price-analysis verdicts at/over the zone reference, filters, PATCH recompute, cross-user 404, review 409 on duplicates, rating aggregates) → open the real page in headless Chromium: register through the actual form, select Russafa in the sidebar, publish a listing through the real form and verify its verdict badge, exercise the operation filter, leave a review, delete the listing, return to the all-zones view — screenshotting each step → kill the server → print a pass/fail summary and exit `0`/`1`.

Pass `--skip-build` to reuse the existing `server/dist`/`server/public` (faster iteration when you only changed test expectations, not app code). Pass `--port <n>` to use a different port.

```bash
node .claude/skills/run-pisos-app/driver.mjs --skip-build --port 4321
```

Screenshots land in `.claude/skills/run-pisos-app/screenshots/`:

| file | shows |
|---|---|
| `01-login.png` | login screen on first load |
| `02-logged-in.png` | zone sidebar + global results right after registering |
| `03-zone-panel.png` | Russafa selected: zone panel with reference prices and reviews |
| `04-listing-published.png` | listing published through the form, verdict badge visible |
| `04b-listing-detail.png` | slide-in detail panel opened from the card's "Ver más" button |
| `05-review-published.png` | review submitted and rendered in the zone panel |
| `06-after-delete.png` | listing removed after clicking its delete button |
| `07-all-zones.png` | back on the "Todas las zonas" global search |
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

Check the `vitest run` summary rather than a hardcoded test count. All server tests use `DB_PATH=:memory:` via `server/tests/setup.ts`, so they never touch a real file; the seeded zones are recreated by the migrations on every in-memory boot, and `tests/helpers/resetDb.ts` deliberately does **not** delete them. Client tests (`client/src/**/*.test.ts`, colocated with the code they cover) run under `jsdom` via `client/vitest.config.ts`, using `@testing-library/preact` for component tests.

---

## Gotchas

- **`node:sqlite` breaks Vite/vitest's module resolution.** Vite doesn't recognize `node:sqlite` as a builtin (it's still experimental) and fails with `Failed to load url sqlite (resolved id: sqlite)`. Fixed in `server/src/db/index.ts` by loading it via `createRequire(import.meta.url)("node:sqlite")` instead of a static `import` — a dynamic `require()` bypasses Vite's static import analysis entirely. If you ever refactor that file back to a plain `import { DatabaseSync } from "node:sqlite"`, the integration tests will fail immediately with that exact error.
- **`server/tsconfig.json` vs `server/tsconfig.build.json`**: the base config has no `rootDir` and includes `tests/`, so `tsc --noEmit` (typecheck/lint) can see test files. The build uses `tsconfig.build.json` (`rootDir: src`, `include: ["src"]`) — using the base config for `npm run build` fails with `TS6059: File ... is not under 'rootDir'`.
- **The OpenAPI YAML doesn't get compiled by `tsc`.** `server/scripts/copy-assets.mjs` copies `src/openapi/openapi.yaml` into `dist/openapi/` after the TypeScript build. If `/docs` 404s after a build, check that script ran (it's chained in `server`'s `build` npm script with `&&`).
- **The client build writes directly into `server/public/`** (`client/vite.config.ts` → `outDir: "../server/public"`, `emptyOutDir: true`). Building the client wipes and regenerates that directory — don't put anything there by hand.
- **Zone reference prices are seed data, not live market data.** The verdicts the API returns are computed against the orientative €/m² values sown by migration `0005_pisos_valencia`. Driver checks that pin exact deviations (0%, +50%) still pass if you change those seeds, because they derive the listing price from the fetched reference — but any test hardcoding absolute prices will drift.

## Troubleshooting

- **`Error: listen EADDRINUSE: address already in use :::3000`** (or whatever port): a previous `npm run dev:server` / `npm start` / driver run left an orphaned `node` process holding the port — this happened repeatedly in development because `tsx watch` and backgrounded shells don't always die when their parent tool call ends. Find and kill it:
  ```bash
  netstat -ano | grep ":3000" | grep LISTENING
  taskkill //PID <pid> //F
  ```
  The driver defaults to port `4310` specifically to avoid colliding with a manually-run dev instance on `3000` — but if you run the driver twice concurrently, or something else is already listening on `4310`, `waitForHealth()` can report "healthy" against that *other* process instead of the one just spawned, making the smoke test pass without actually exercising your new build. If results look stale after a change, kill everything on the port first and rerun.
- **`ExperimentalWarning: SQLite is an experimental feature`** printed on every server start: expected, harmless, comes from Node itself for `node:sqlite`. Not a driver bug.
- **Cross-user access must 404, not 403.** `listingService` and `reviewService` throw `NotFoundError` rather than a 403 when the resource's owner doesn't match `req.user.id`, so a cross-tenant probe can't distinguish "doesn't exist" from "exists but isn't yours" (reads of listings/reviews are intentionally public to any authenticated user — it's a search portal; only mutations are owner-scoped). If you add a new resource, follow the same pattern rather than introducing a 403 path.
