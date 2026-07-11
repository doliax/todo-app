# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Pisos València — multi-user flat-search app for València by zone (barrio): npm-workspaces monorepo with `server/` (Express + TypeScript REST API, SQLite via `node:sqlite`) and `client/` (Vite + Preact/htm frontend, built into `server/public/`). Users browse 16 seeded zones with reference €/m² prices, publish listings that get an automatic price verdict against their zone, and leave per-zone reviews. Requires Node.js ≥ 22.5. README.md (in Spanish) is a deliberately concise public-facing overview (features, setup, API summary, env vars); the reasoning behind design decisions lives here and in code comments — keep the README short when updating it.

## Commands

All from the repo root:

```bash
npm install               # installs both workspaces
npm run dev:server        # API on :3000 (tsx watch)
npm run dev:client        # frontend on :5173, proxies /api and /docs to :3000
npm run build             # server tsc + client vite build (client output → server/public/)
npm start                 # serve the production build on :3000
npm run lint              # ESLint, both workspaces
npm run typecheck         # tsc --noEmit, both workspaces
npm test                  # vitest, both workspaces
npm run verify            # lint + typecheck + test + build — run before considering a change done
```

Single test file: `npm run test --workspace server -- tests/unit/listingService.test.ts` (or `--workspace client -- src/api.test.ts`). Watch mode: `npm run test:watch --workspace server`. Coverage: `npm run test:coverage`.

End-to-end verification (real HTTP against every API endpoint + Playwright driving the real UI with screenshots):

```bash
node .claude/skills/run-pisos-app/driver.mjs            # builds, runs on :4310 with in-memory DB
node .claude/skills/run-pisos-app/driver.mjs --skip-build --port 4321
```

See `.claude/skills/run-pisos-app/SKILL.md` for one-time Playwright setup. The expected workflow for any change: implement → `npm run verify` → run the driver → review the diff (`summarize-changes` skill or /code-review) → commit.

## Architecture

**Request flow (server):** `route → zod validation middleware + requireAuth → controller → service → repository → SQLite`. Each layer lives in its own directory under `server/src/`. Domain errors (`NotFoundError`, `ValidationError`, `UnauthorizedError`, `ConflictError` in `src/errors/`) are thrown from any layer and resolved centrally in the `errorHandler` middleware — don't handle HTTP status codes inside services or repositories.

**Domain & ownership:** zones are shared read-only reference data (seeded by migration `0005`, one row per barrio with orientative sale/rent €/m²). Listings and zone reviews belong to a user. Reads of listings/reviews are open to any authenticated user (it's a search portal); mutations are owner-only and return a uniform `404` (never `403`) for cross-user access, so resource ownership isn't leaked. Reviews are unique per `(zone, user)` — a duplicate returns `409`. Preserve these patterns when adding endpoints.

**Price analysis:** `server/src/services/priceAnalysis.ts` is a pure function (price / m² vs. the zone's reference for that operation → verdict `por_debajo` / `en_mercado` / `por_encima` / `muy_por_encima` at ±10% / +25% thresholds). Verdicts are computed on read, never persisted. The listing repository JOINs the zone reference prices for the service to consume; the service strips them from responses (only `analysis.referencePriceM2` is exposed).

**Auth:** server-side sessions, not JWT. Session tokens are `crypto.randomBytes`, stored sha256-hashed in the `sessions` table; the cookie is httpOnly and signed (`COOKIE_SECRET`). Passwords use `bcryptjs`. Reviews expose the author's `displayName`, never the email.

**Database:** `node:sqlite` (built-in, experimental — a startup `ExperimentalWarning` is expected). It's loaded via `createRequire` in `server/src/db/index.ts` because Vite/vitest's module analyzer doesn't recognize it as a builtin; keep that pattern. Schema changes go through versioned migrations in `server/src/db/migrations/` — each is a TS module `{ version, name, up(db) }` run transactionally by `migrator.ts` and recorded in `schema_migrations`. Add a new numbered migration; never edit an applied one.

**Frontend:** Preact with `htm` tagged template literals — no JSX, no JSX build config; keep components in that style. State lives in plain `@preact/signals` stores under `client/src/state/` (auth, zones, listings, reviews); components reading `.value` subscribe automatically — no Context/Provider. `client/src/api.ts` is the typed HTTP client mirroring the API surface.

**Tests (server):** `tests/unit/` covers services and the price analysis with mocked repositories; `tests/integration/` hits real endpoints via supertest with an in-memory DB (zones are re-seeded by migrations on every boot; `resetDb` deliberately doesn't delete them). `tests/helpers/` provides `registerAndLogin` (returns an authenticated agent) and `resetDb` — use them rather than reimplementing setup.

**Shared contracts:** the `contracts/` workspace (`@pisos-valencia/contracts`) holds the API types shared by server and client (`Operation`, `PriceAnalysis`, `ListingResponse`, search filters…). It is type-only — always `import type` from it; server models/services and `client/src/types.ts` re-export from there. Add new shared shapes in `contracts/src/index.ts` instead of duplicating interfaces. `AGENTS.md` is just a pointer to this file — don't duplicate guidance there.

**Config:** all server env vars are defined and validated with zod in `server/src/config/env.ts` (defaults for everything in dev; production startup fails on default `COOKIE_SECRET` or wildcard `CORS_ORIGIN`). Add new env vars there, not via raw `process.env`.

## Constraints

- **No natively compiled dependencies** (that's why `node:sqlite` and `bcryptjs` over `better-sqlite3`/`bcrypt`). Tests and builds must pass both on Windows (local dev) and on Linux (CI runs on `ubuntu-latest` only).
- CI (`.github/workflows/ci.yml`) runs lint, typecheck, server tests with coverage, client tests, both builds, and a Docker image build on every push/PR.
