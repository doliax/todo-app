# Pisos València

Buscador de pisos por zonas de València construido como proyecto de referencia: arquitectura en capas, TypeScript de extremo a extremo, autenticación por sesión, persistencia real con migraciones versionadas, tests automatizados, documentación de API y contenerización.

La idea de producto: eliges una zona (barrio) de València y la app te enseña **los precios de la zona**, te dice **si el precio de cada anuncio es correcto para esa zona** (comparándolo con un precio de referencia €/m²) y te muestra **opiniones de gente** que conoce el barrio.

## 🤖 Vibecoding con Claude Code

Este proyecto está **100% vibecodeado**: todo el código ha sido escrito por [Claude Code](https://claude.com/claude-code) a partir de prompts en lenguaje natural, sin escribir código a mano. Pero no es un "acepta todo y reza" — el flujo de trabajo usa las herramientas del ecosistema de Claude para mantener calidad de producción:

### Skills personalizadas (`.claude/skills/`)

Las *skills* son instrucciones reutilizables que el agente carga bajo demanda. Este repo define dos propias:

- **`run-pisos-app`** — un arnés completo de verificación: compila el monorepo, arranca el servidor en un puerto aislado con base de datos en memoria, ejercita **todos los endpoints de la API por HTTP real** (auth, zonas, anuncios con análisis de precio, opiniones, filtros, 404 uniforme entre usuarios) y después conduce la **UI real con Playwright** (registro, elegir zona, publicar anuncio, filtrar, opinar, borrar) guardando capturas de pantalla. Cualquier agente futuro puede verificar un cambio de extremo a extremo ejecutando `node .claude/skills/run-pisos-app/driver.mjs`, sin redescubrir cómo se lanza la app.
- **`summarize-changes`** — un revisor de código: inyecta el `git diff HEAD` en el contexto y le pide al agente actuar como revisor senior (corrección, convenciones, manejo de errores, seguridad, tests, rendimiento) **antes de cada commit**.

### Prompt engineering aplicado

El proyecto evolucionó en iteraciones dirigidas por prompts cada vez más exigentes, no en un único prompt gigante:

1. *"Crea una todo app con Express"* → prototipo básico.
2. *"Reescríbela como un monorepo de calidad de producción"* → arquitectura en capas (route → validación → controller → service → repository), zod, tests unitarios + integración, Docker multi-stage, CI.
3. *"Hazla multi-usuario y multi-proyecto"* → auth por sesión, migraciones versionadas, control de propiedad (ownership) con `404` uniforme, frontend migrado a Preact + signals.
4. *"Rediséñala como un buscador de pisos en València"* → nuevo dominio (zonas, anuncios, opiniones) sobre la misma arquitectura y garantías de seguridad, con análisis de precio por zona.

Técnicas usadas en los prompts: pedir **decisiones de diseño justificadas** (ver la sección más abajo — cada elección técnica documenta su porqué), imponer **restricciones explícitas** ("sin dependencias nativas compiladas", "los tests deben pasar en Windows y en CI"), y exigir **verificación antes de dar algo por terminado** (lint + typecheck + tests + build vía `npm run verify`).

### Bucle de trabajo del agente

Cada cambio sigue el mismo ciclo: implementar → `npm run verify` (lint, typecheck, tests, build) → ejecutar la skill `run-pisos-app` para probar la app real (API + navegador) → revisar el diff con `summarize-changes` / `/code-review` → commit. Los propios ficheros de este repo (`.claude/`, este README, los mensajes de commit) forman parte del contexto que los futuros agentes reutilizan: el repositorio está diseñado tanto para humanos como para agentes.

## Funcionalidades

- **Multi-usuario**: registro/login/logout con sesiones server-side (cookie httpOnly firmada), contraseñas con `bcryptjs`.
- **16 zonas de València** sembradas como datos de referencia (El Carmen, Russafa, Benimaclet, El Cabanyal, Patraix…), cada una con su distrito, descripción y **precios de referencia orientativos** de venta (€/m²) y alquiler (€/m²/mes).
- **Anuncios de pisos** publicados por los usuarios: venta o alquiler, precio, superficie, habitaciones, baños, planta y descripción.
- **Análisis de precio automático**: cada anuncio se devuelve con su €/m², el precio de referencia de su zona y un veredicto — *por debajo del precio de la zona*, *en línea con la zona*, *por encima* o *muy por encima* — con la desviación porcentual exacta. El umbral es ±10% (y +25% para "muy por encima").
- **Estadísticas reales por zona**: además de la referencia, el detalle de zona agrega el precio medio real de los anuncios publicados (por operación) y su número.
- **Opiniones por zona**: valoración 1–5 estrellas + comentario, una por usuario y zona (editable/eliminable por su autor). El listado de zonas muestra la valoración media.
- **Búsqueda con filtros**: por zona, operación (venta/alquiler), precio mín/máx, habitaciones mínimas y texto, con ordenación por fecha, precio, €/m² o superficie.
- **"Fotos" ilustrativas generadas**: cada anuncio muestra una ilustración SVG determinista de una fachada mediterránea derivada de sus datos (habitaciones → columnas de ventanas, planta → altura, id → paleta). Sin subida de ficheros ni imágenes externas, así que la CSP de `helmet` (`img-src 'self'`) se mantiene intacta.
- **Tema claro/oscuro y tipografía** persistentes por usuario (localStorage).
- **Interfaz "vibrant glass"**: superficies translúcidas con blur, acentos en degradado violeta→fucsia, fondo aurora animado y microinteracciones — todo en CSS puro y respetando `prefers-reduced-motion`.

> **Nota sobre los datos**: los precios de referencia por zona son datos **sembrados y orientativos** (migración `0005_pisos_valencia`), pensados para que el análisis funcione desde el primer arranque. No son datos de mercado en tiempo real ni deben usarse para decisiones de compra.

## Arquitectura

Monorepo con npm workspaces:

```
.
├── server/                # API REST en TypeScript (Express)
│   ├── src/
│   │   ├── config/        # Validación de variables de entorno (zod)
│   │   ├── db/
│   │   │   ├── migrations/  # Migraciones versionadas (0001..000N, TS) + seed de zonas
│   │   │   ├── migrator.ts  # Runner de migraciones (tabla schema_migrations)
│   │   │   └── index.ts     # Conexión SQLite (node:sqlite)
│   │   ├── models/        # Tipos de dominio + mapeo fila↔dominio (zone, listing, review…)
│   │   ├── repositories/  # Acceso a datos (capa de persistencia)
│   │   ├── services/      # Lógica de negocio, ownership y análisis de precio
│   │   ├── controllers/   # Adaptadores HTTP
│   │   ├── routes/        # Definición de endpoints (auth, zones, listings, reviews)
│   │   ├── middleware/     # Validación (zod), requireAuth (sesión), manejo de errores
│   │   ├── errors/         # Jerarquía de errores de dominio
│   │   ├── openapi/        # Especificación OpenAPI + loader
│   │   └── app.ts / server.ts
│   ├── tests/
│   │   ├── unit/           # Servicios y análisis de precio con repositorios mockeados
│   │   ├── integration/    # Endpoints reales vía supertest
│   │   └── helpers/        # registerAndLogin (agent autenticado), resetDb
│   └── public/              # Build del cliente (generado, no versionado)
├── client/                 # Frontend en TypeScript + Vite + Preact/htm
│   └── src/
│       ├── api.ts           # Cliente HTTP tipado (auth, zones, listings, reviews)
│       ├── app.ts            # Punto de entrada, monta AuthScreen o Dashboard
│       ├── state/            # Stores reactivos (@preact/signals): auth, zones, listings, reviews
│       ├── components/       # Componentes Preact (htm, sin JSX/build step)
│       ├── theme.ts / font.ts  # Preferencias persistentes (localStorage)
│       └── toast.ts           # Notificaciones
├── Dockerfile               # Build multi-stage
├── docker-compose.yml
└── .github/workflows/ci.yml
```

**Flujo de una petición:** `route → middleware de validación (zod) + requireAuth → controller → service (reglas de negocio + propiedad) → repository (SQL) → base de datos`. Los errores de dominio (`NotFoundError`, `ValidationError`, `UnauthorizedError`, `ConflictError`) se lanzan en cualquier capa y se resuelven de forma centralizada en `errorHandler`.

**Modelo de dominio y propiedad:** las zonas son datos de referencia compartidos (solo lectura); los anuncios y las opiniones pertenecen a un usuario. Como es un buscador, **cualquier usuario autenticado puede leer** todos los anuncios y opiniones, pero **solo su autor puede modificarlos o eliminarlos** — y un intento de mutación ajena responde `404` (no `403`), para no confirmar la existencia ni la propiedad de recursos de otros usuarios. Cada opinión es única por `(zona, usuario)`: repetir devuelve `409`.

**Análisis de precio** (`server/src/services/priceAnalysis.ts`): función pura que divide precio entre superficie, lo compara con el precio de referencia de la zona para esa operación y clasifica la desviación: ≤ −10% *por debajo*, ±10% *en mercado*, +10–25% *por encima*, > +25% *muy por encima*. Al ser pura y estar separada del repositorio es trivial de testear y de recalibrar.

### Decisiones de diseño

- **Persistencia con `node:sqlite`**: módulo nativo de Node 22+, evita dependencias nativas compiladas (`better-sqlite3`) que suelen dar problemas en Windows/CI. Es experimental (Node emite un aviso en consola), asumible para este proyecto.
- **Vite no reconoce aún `node:sqlite` como built-in**, así que `server/src/db/index.ts` lo carga con `createRequire` en vez de un `import` estático, evitando que el analizador de módulos de Vite/vitest falle en tests.
- **Migraciones versionadas** (`server/src/db/migrator.ts` + `db/migrations/`): cada migración es un módulo TS `{ version, name, up(db) }`, ejecutado dentro de una transacción y registrado en `schema_migrations`. La migración `0005` hace el corte de dominio (elimina las tablas del gestor de tareas, crea `zones`/`listings`/`zone_reviews` y siembra las 16 zonas); `users` y `sessions` se conservan porque la autenticación no cambió.
- **El veredicto de precio se calcula en el servidor, no se persiste**: es una función del precio del anuncio y de la referencia de la zona, así que guardarlo lo dejaría obsoleto ante cualquier cambio de referencia. Calcularlo al leer garantiza consistencia y sale gratis a esta escala.
- **Los precios de referencia internos no se filtran en las respuestas de anuncios**: el repositorio los trae en el JOIN para que el servicio calcule el análisis, y el servicio los descarta antes de responder (la referencia usada sí viaja dentro de `analysis.referencePriceM2`, que es la que el cliente muestra).
- **Sesiones server-side, no JWT**: el token de sesión se genera con `crypto.randomBytes` y se guarda hasheado (`sha256`) en la tabla `sessions`; la cookie es httpOnly y firmada (`cookie-parser` + `COOKIE_SECRET`). Se prefirió sobre JWT por ser más simple de revocar/expirar sin lógica de refresh tokens, adecuado para una SPA same-origin.
- **`bcryptjs` en vez de `bcrypt`/`argon2`**: es JS puro, sin binarios precompilados ni `node-gyp`, manteniendo la propiedad de "sin dependencias nativas extra" que ya tenía el proyecto con `node:sqlite`.
- **Frontend con Preact + htm**: `htm` usa *tagged template literals* en vez de JSX, por lo que no hace falta configurar `jsx` en Vite/tsconfig. Estado con `@preact/signals`: los stores (`state/*.ts`) son señales planas; los componentes que leen `.value` en su render se suscriben automáticamente, sin Context/Provider.
- **Las opiniones exponen `displayName`, nunca el email**: el repositorio de opiniones hace JOIN con `users` solo para el nombre visible del autor.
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

| Script | Descripción |
| --- | --- |
| `npm run lint` | ESLint en server y client |
| `npm run typecheck` | `tsc --noEmit` en ambos paquetes |
| `npm test` | Tests de server y client (vitest), ambos workspaces |
| `npm run test:coverage` | Tests del servidor con reporte de cobertura |
| `npm run build` | Build de producción de server y client |
| `npm run verify` | lint + typecheck + test + build, en ese orden |

## API

Resumen de la superficie (spec completa en `/docs`):

| Método y ruta | Descripción |
| --- | --- |
| `POST /api/auth/register` · `login` · `logout`, `GET /api/auth/me` | Autenticación por sesión |
| `GET /api/zones` | Zonas con precios de referencia, nº de anuncios y valoración media |
| `GET /api/zones/:id` | Detalle con precio medio real de los anuncios (por operación) |
| `GET /api/zones/:id/reviews` · `POST` | Opiniones de la zona (una por usuario, `409` si se repite) |
| `PATCH /api/reviews/:id` · `DELETE` | Editar/eliminar una opinión propia (`404` uniforme si es ajena) |
| `GET /api/listings` | Búsqueda con filtros (`zoneId`, `operation`, `minPrice`, `maxPrice`, `minRooms`, `q`, `sort`, `order`); cada resultado incluye `analysis` |
| `POST /api/listings` | Publicar anuncio (valida zona existente y límites de cordura) |
| `GET /api/listings/:id` · `PATCH` · `DELETE` | Detalle / editar / eliminar (mutaciones solo del autor, `404` uniforme) |

## Docker

```bash
COOKIE_SECRET=$(openssl rand -hex 32) docker compose up --build
```

`COOKIE_SECRET` es obligatorio (mínimo 16 caracteres): `server/src/config/env.ts` rechaza el arranque en `NODE_ENV=production` si falta o si sigue siendo el valor de desarrollo por defecto, ya que firma las cookies de sesión. Puedes definirlo en el entorno como arriba o en un fichero `.env` junto a `docker-compose.yml`.

Levanta la app en `http://localhost:3000` con la base de datos SQLite persistida en un volumen (`pisos-data`). La imagen se construye en tres etapas (dependencias → build → runtime) para mantener la imagen final mínima y ejecuta el proceso con un usuario no root.

## CI

`.github/workflows/ci.yml` ejecuta en cada push/PR: lint, typecheck, tests de servidor con cobertura, tests de cliente, build de ambos paquetes, y un build de la imagen Docker como verificación adicional.

## Variables de entorno (server)

Definidas y validadas con zod en `server/src/config/env.ts`:

| Variable | Default | Descripción |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development` \| `test` \| `production` |
| `PORT` | `3000` | Puerto HTTP |
| `DB_PATH` | `data/pisos.db` | Ruta del fichero SQLite (`:memory:` en tests) |
| `LOG_LEVEL` | `info` | Nivel de logging (pino) |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Ventana del rate limiter |
| `RATE_LIMIT_MAX` | `100` | Peticiones máximas por ventana e IP para la API general |
| `AUTH_RATE_LIMIT_WINDOW_MS` | `900000` (15 min) | Ventana del límite reforzado de autenticación |
| `AUTH_RATE_LIMIT_MAX` | `10` | Peticiones máximas por IP a login y registro dentro de la ventana |
| `CORS_ORIGIN` | `*` | Origen permitido por CORS — **rechazado en `NODE_ENV=production`** (incompatible con cookies de sesión); especifica un origen concreto |
| `COOKIE_SECRET` | *(valor de desarrollo, inseguro)* | Firma las cookies de sesión — **obligatorio sobrescribirlo en producción** (mínimo 16 caracteres); el arranque falla si sigue siendo el valor por defecto |
| `SESSION_TTL_MS` | `604800000` (7 días) | Duración de una sesión desde el login |

## Seguridad y fiabilidad

- Cabeceras de seguridad con `helmet`
- Rate limiting por IP con `express-rate-limit`
- Validación estricta de entrada con `zod` en cada endpoint (incluidos los query params de búsqueda: columnas de ordenación por lista blanca, nunca interpoladas)
- SQL siempre con sentencias preparadas y parámetros; el input del usuario jamás se concatena en el SQL
- Sesiones con cookie httpOnly firmada; el token de sesión se guarda hasheado (`sha256`) en la base de datos, nunca en texto plano
- Contraseñas con `bcryptjs` (hash + salt); nunca se devuelven en las respuestas de la API — y las opiniones solo exponen el nombre visible del autor, nunca su email
- Mutaciones de anuncios/opiniones restringidas a su autor con `404` uniforme (nunca `403`) ante acceso cruzado entre usuarios
- Límites de cordura en los datos de anuncios (precio ≤ 10M €, superficie 10–1000 m², valoraciones 1–5) para rechazar errores de tecleo obvios
- Limpieza de sesiones expiradas de forma perezosa (al usarlas) y periódica (cada hora)
- Apagado ordenado (`SIGINT`/`SIGTERM`) que cierra el servidor HTTP y la conexión SQLite antes de salir
- Logging estructurado con `pino` (formato legible en desarrollo, JSON en producción)

## Advertencias conocidas

- `npm audit` reporta vulnerabilidades moderadas/altas en `esbuild`/`vite`, limitadas al **servidor de desarrollo** de Vite (no afectan al build de producción ni al bundle servido). Se resolverán al actualizar a Vite 6/Vitest 3 cuando el ecosistema de plugins lo soporte sin cambios rotos.
- `node:sqlite` es una API experimental de Node; Node emite un `ExperimentalWarning` al arrancar. No afecta a la funcionalidad.
- `COOKIE_SECRET` tiene un valor por defecto pensado solo para desarrollo local. `server/src/config/env.ts` rechaza el arranque en `NODE_ENV=production` si no se sobrescribe (o si `CORS_ORIGIN` sigue en `*`), para no exponer cookies de sesión falsificables por defecto.
- Los precios de referencia por zona son datos sembrados orientativos; para un producto real habría que alimentarlos desde una fuente de mercado actualizada.
