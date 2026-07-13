# Pisos València

[![CI](https://github.com/doliax/todo-app/actions/workflows/ci.yml/badge.svg)](https://github.com/doliax/todo-app/actions/workflows/ci.yml)

Buscador de pisos por zonas (barrios) de València. Eliges una zona y la app te muestra sus precios de referencia, te dice si el precio de cada anuncio es razonable para esa zona y recoge opiniones de la gente sobre el barrio.

> Proyecto de demostración construido íntegramente con [Claude Code](https://claude.com/claude-code). Los precios de referencia por zona son **datos sembrados orientativos**, no datos de mercado reales.

## Cómo funciona

- **16 zonas de València** (Russafa, El Carmen, Benimaclet, El Cabanyal…) vienen sembradas con precios de referencia de venta (€/m²) y alquiler (€/m²/mes).
- Los usuarios registrados **publican anuncios** (venta o alquiler) con precio, superficie, habitaciones, baños y planta.
- Cada anuncio recibe un **veredicto de precio automático** al compararlo con la referencia de su zona: *por debajo*, *en línea*, *por encima* o *muy por encima* del mercado, con la desviación porcentual exacta (umbrales ±10 % y +25 %).
- Cada zona muestra además el **precio medio real** de sus anuncios y las **opiniones** de los usuarios (1–5 estrellas, una por persona y zona).
- Búsqueda con filtros (zona, operación, precio, habitaciones, texto, «mis anuncios»), ordenación por fecha, precio, €/m² o superficie, y paginación.

## Stack

- **Servidor:** Node.js + Express + TypeScript, SQLite (`node:sqlite`, sin dependencias nativas compiladas), sesiones server-side con cookie firmada, validación con zod, migraciones versionadas.
- **Cliente:** Vite + Preact/htm con `@preact/signals` (sin JSX ni build extra), compilado dentro de `server/public/`.
- **Calidad:** vitest (unitarios + integración con supertest), ESLint, CI en GitHub Actions, Docker multi-stage.

## Puesta en marcha

Requiere Node.js ≥ 22.5.

```bash
npm install

# Desarrollo (recarga en caliente)
npm run dev:server   # API en :3000
npm run dev:client   # Frontend en :5173 (proxy /api y /docs a :3000)

# Producción
npm run build
npm start            # todo en http://localhost:3000
```

- Documentación interactiva de la API: `http://localhost:3000/docs`
- Health check: `http://localhost:3000/health`

## Scripts

| Script | Descripción |
| --- | --- |
| `npm run verify` | lint + typecheck + tests + build, en ese orden |
| `npm test` | Tests de server y client (vitest) |
| `npm run test:coverage` | Tests del servidor con cobertura |
| `npm run lint` / `npm run typecheck` | ESLint / `tsc --noEmit` en ambos workspaces |

## API

Toda la API (salvo `/api/auth` y `/health`) requiere sesión. Resumen (spec completa en `/docs`):

| Endpoint | Descripción |
| --- | --- |
| `POST /api/auth/register` · `login` · `logout`, `GET /api/auth/me` | Autenticación por sesión |
| `GET /api/zones`, `GET /api/zones/:id` | Zonas con precios de referencia, medias reales y valoración |
| `GET/POST /api/zones/:id/reviews`, `PATCH/DELETE /api/reviews/:id` | Opiniones por zona (una por usuario) |
| `GET/POST /api/listings`, `GET/PATCH/DELETE /api/listings/:id` | Anuncios con análisis de precio (`analysis`) |

Las mutaciones solo las puede hacer el autor del recurso; un acceso ajeno responde `404` uniforme.

## Variables de entorno

Definidas y validadas en `server/src/config/env.ts` (todas tienen default en desarrollo). Las relevantes en producción:

| Variable | Default | Descripción |
| --- | --- | --- |
| `PORT` | `3000` | Puerto HTTP |
| `DB_PATH` | `data/pisos.db` | Fichero SQLite (`:memory:` en tests) |
| `COOKIE_SECRET` | *(solo dev)* | Firma las cookies de sesión — **obligatorio en producción** |
| `CORS_ORIGIN` | `*` | Origen permitido — **debe ser concreto en producción** |
| `AUTH_RATE_LIMIT_WINDOW_MS` | `900000` (15 min) | Ventana del límite reforzado de login/registro |
| `AUTH_RATE_LIMIT_MAX` | `10` | Peticiones máximas por IP a login/registro en esa ventana |

## Docker

```bash
COOKIE_SECRET=$(openssl rand -hex 32) docker compose up --build
```

Sirve la app en `http://localhost:3000` con la base de datos persistida en el volumen `pisos-data`.
