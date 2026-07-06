# Todo App

Aplicación de gestión de tareas construida como proyecto de referencia: arquitectura en capas, TypeScript de extremo a extremo, persistencia real, tests automatizados, documentación de API y contenerización.

## Arquitectura

Monorepo con npm workspaces:

```
.
├── server/                # API REST en TypeScript (Express)
│   ├── src/
│   │   ├── config/        # Validación de variables de entorno (zod)
│   │   ├── db/            # Conexión SQLite y migraciones
│   │   ├── models/        # Tipos de dominio
│   │   ├── repositories/  # Acceso a datos (capa de persistencia)
│   │   ├── services/      # Lógica de negocio
│   │   ├── controllers/   # Adaptadores HTTP
│   │   ├── routes/        # Definición de endpoints
│   │   ├── middleware/    # Validación, manejo de errores
│   │   ├── errors/        # Jerarquía de errores de dominio
│   │   ├── openapi/       # Especificación OpenAPI + loader
│   │   └── app.ts / server.ts
│   ├── tests/
│   │   ├── unit/          # Servicios con repositorio mockeado
│   │   └── integration/   # Endpoints reales vía supertest
│   └── public/            # Build del cliente (generado, no versionado)
├── client/                # Frontend en TypeScript + Vite (sin frameworks)
│   └── src/
│       ├── api.ts         # Cliente HTTP tipado
│       ├── state.ts       # Store observable minimalista
│       ├── render.ts      # Renderizado DOM
│       ├── theme.ts       # Tema claro/oscuro persistente
│       └── toast.ts       # Notificaciones
├── Dockerfile              # Build multi-stage
├── docker-compose.yml
└── .github/workflows/ci.yml
```

**Flujo de una petición:** `route → middleware de validación (zod) → controller → service (reglas de negocio) → repository (SQL) → base de datos`. Los errores de dominio (`NotFoundError`, `ValidationError`) se lanzan en cualquier capa y se resuelven de forma centralizada en `errorHandler`.

### Decisiones de diseño

- **Persistencia con `node:sqlite`**: módulo nativo de Node 22+, evita dependencias nativas compiladas (`better-sqlite3`) que suelen dar problemas en Windows/CI. Es experimental (Node emite un aviso en consola), asumible para este proyecto.
- **Vite no reconoce aún `node:sqlite` como built-in**, así que `server/src/db/index.ts` lo carga con `createRequire` en vez de un `import` estático, evitando que el analizador de módulos de Vite/vitest falle en tests.
- **Sin frontend framework**: la app es pequeña; un store observable de ~40 líneas cubre la necesidad sin la sobrecarga de una dependencia de UI.
- **Monorepo con workspaces** en lugar de un único `package.json`: separa dependencias de servidor (runtime) y cliente (build-time), y permite compilar/testear cada uno de forma independiente.

## Requisitos

- Node.js ≥ 22.5 (usa `node:sqlite`)

## Puesta en marcha

```bash
npm install

# Desarrollo (dos procesos, con recarga en caliente y proxy de API)
npm run dev:server   # API en :3000
npm run dev:client   # Frontend en :5173, proxy /api y /docs hacia :3000

# Producción
npm run build        # compila server y client (client se copia a server/public)
npm start            # sirve todo desde :3000
```

Documentación interactiva de la API: `http://localhost:3000/docs`
Health check: `http://localhost:3000/health`

## Scripts disponibles (raíz)

| Script                 | Descripción                                      |
| ---------------------- | ------------------------------------------------- |
| `npm run lint`         | ESLint en server y client                          |
| `npm run typecheck`    | `tsc --noEmit` en ambos paquetes                   |
| `npm test`             | Tests del servidor (vitest)                        |
| `npm run test:coverage`| Tests con reporte de cobertura                     |
| `npm run build`        | Build de producción de server y client             |
| `npm run verify`       | lint + typecheck + test + build, en ese orden      |

## Docker

```bash
docker compose up --build
```

Levanta la app en `http://localhost:3000` con la base de datos SQLite persistida en un volumen (`todo-data`). La imagen se construye en tres etapas (dependencias → build → runtime) para mantener la imagen final mínima y ejecuta el proceso con un usuario no root.

> Nota: el Dockerfile no se ha podido validar en este entorno de desarrollo porque no hay Docker instalado; sigue las prácticas estándar de multi-stage build pero conviene ejecutar `docker compose up --build` una vez antes de confiar en él en producción.

## CI

`.github/workflows/ci.yml` ejecuta en cada push/PR: lint, typecheck, tests con cobertura, build de ambos paquetes, y un build de la imagen Docker como verificación adicional.

## Variables de entorno (server)

Definidas y validadas con zod en `server/src/config/env.ts`:

| Variable                | Default            | Descripción                              |
| ------------------------ | ------------------ | ----------------------------------------- |
| `NODE_ENV`               | `development`      | `development` \| `test` \| `production`  |
| `PORT`                   | `3000`              | Puerto HTTP                               |
| `DB_PATH`                | `data/tasks.db`     | Ruta del fichero SQLite (`:memory:` en tests) |
| `LOG_LEVEL`              | `info`              | Nivel de logging (pino)                   |
| `RATE_LIMIT_WINDOW_MS`   | `60000`             | Ventana del rate limiter                  |
| `RATE_LIMIT_MAX`         | `100`               | Peticiones máximas por ventana e IP       |
| `CORS_ORIGIN`            | `*`                 | Origen permitido por CORS                 |

## Seguridad y fiabilidad

- Cabeceras de seguridad con `helmet`
- Rate limiting por IP con `express-rate-limit`
- Validación estricta de entrada con `zod` en cada endpoint mutante
- Apagado ordenado (`SIGINT`/`SIGTERM`) que cierra el servidor HTTP y la conexión SQLite antes de salir
- Logging estructurado con `pino` (formato legible en desarrollo, JSON en producción)

## Advertencias conocidas

- `npm audit` reporta vulnerabilidades moderadas/altas en `esbuild`/`vite`, limitadas al **servidor de desarrollo** de Vite (no afectan al build de producción ni al bundle servido). Se resolverán al actualizar a Vite 6/Vitest 3 cuando el ecosistema de plugins lo soporte sin cambios rotos.
- `node:sqlite` es una API experimental de Node; Node emite un `ExperimentalWarning` al arrancar. No afecta a la funcionalidad.
