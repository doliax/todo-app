# Todo App

Gestor de tareas multi-usuario y multi-proyecto construido como proyecto de referencia: arquitectura en capas, TypeScript de extremo a extremo, autenticación por sesión, persistencia real con migraciones versionadas, tests automatizados, documentación de API y contenerización.

## 🤖 Vibecoding con Claude Code

Este proyecto está **100% vibecodeado**: todo el código ha sido escrito por [Claude Code](https://claude.com/claude-code) a partir de prompts en lenguaje natural, sin escribir código a mano. Pero no es un "acepta todo y reza" — el flujo de trabajo usa las herramientas del ecosistema de Claude para mantener calidad de producción:

### Skills personalizadas (`.claude/skills/`)

Las *skills* son instrucciones reutilizables que el agente carga bajo demanda. Este repo define dos propias:

- **`run-todo-app`** — un arnés completo de verificación: compila el monorepo, arranca el servidor en un puerto aislado con base de datos en memoria, ejercita **todos los endpoints de la API por HTTP real** (auth, proyectos, tareas, subtareas, etiquetas, filtros) y después conduce la **UI real con Playwright** (registro, crear/editar/completar/borrar tareas, cambiar de proyecto) guardando capturas de pantalla. Cualquier agente futuro puede verificar un cambio de extremo a extremo ejecutando `node .claude/skills/run-todo-app/driver.mjs`, sin redescubrir cómo se lanza la app.
- **`summarize-changes`** — un revisor de código: inyecta el `git diff HEAD` en el contexto y le pide al agente actuar como revisor senior (corrección, convenciones, manejo de errores, seguridad, tests, rendimiento) **antes de cada commit**.

### Prompt engineering aplicado

El proyecto evolucionó en iteraciones dirigidas por prompts cada vez más exigentes, no en un único prompt gigante:

1. *"Crea una todo app con Express"* → prototipo básico.
2. *"Reescríbela como un monorepo de calidad de producción"* → arquitectura en capas (route → validación → controller → service → repository), zod, tests unitarios + integración, Docker multi-stage, CI.
3. *"Hazla multi-usuario y multi-proyecto"* → auth por sesión, migraciones versionadas, control de propiedad (ownership) con `404` uniforme, frontend migrado a Preact + signals.

Técnicas usadas en los prompts: pedir **decisiones de diseño justificadas** (ver la sección más abajo — cada elección técnica documenta su porqué), imponer **restricciones explícitas** ("sin dependencias nativas compiladas", "los tests deben pasar en Windows y en CI"), y exigir **verificación antes de dar algo por terminado** (lint + typecheck + tests + build vía `npm run verify`).

### Bucle de trabajo del agente

Cada cambio sigue el mismo ciclo: implementar → `npm run verify` (lint, typecheck, tests, build) → ejecutar la skill `run-todo-app` para probar la app real (API + navegador) → revisar el diff con `summarize-changes` / `/code-review` → commit. Los propios ficheros de este repo (`.claude/`, este README, los mensajes de commit) forman parte del contexto que los futuros agentes reutilizan: el repositorio está diseñado tanto para humanos como para agentes.

## Funcionalidades

- **Multi-usuario**: registro/login/logout con sesiones server-side (cookie httpOnly firmada), contraseñas con `bcryptjs`.
- **Multi-proyecto**: cada usuario organiza sus tareas en proyectos independientes, con un selector en la barra lateral.
- **Tareas enriquecidas**: prioridad (`low`/`medium`/`high`/`urgent`), fecha límite, etiquetas y subtareas.
- **Búsqueda, filtro y orden**: por texto, prioridad, etiqueta, estado completado, y ordenación por fecha de creación/límite/prioridad/título.
- **Panel de detalle**: edición de prioridad, fecha límite, etiquetas y subtareas de una tarea sin salir de la vista principal.
- **Tema claro/oscuro y tipografía** persistentes por usuario (localStorage).
- **Interfaz "vibrant glass"**: superficies translúcidas con blur, acentos en degradado violeta→fucsia, fondo aurora animado y microinteracciones (entrada escalonada de tareas, checkbox con rebote, panel deslizante) — todo en CSS puro y respetando `prefers-reduced-motion`.
- **Exportación a Airtable** (opcional): un clic sincroniza las tareas del proyecto actual con una base de Airtable vía upsert. Ver [Integración con Airtable](#integración-con-airtable-opcional).

## Arquitectura

Monorepo con npm workspaces:

```
.
├── server/                # API REST en TypeScript (Express)
│   ├── src/
│   │   ├── config/        # Validación de variables de entorno (zod)
│   │   ├── db/
│   │   │   ├── migrations/  # Migraciones versionadas (0001..000N, TS)
│   │   │   ├── migrator.ts  # Runner de migraciones (tabla schema_migrations)
│   │   │   └── index.ts     # Conexión SQLite (node:sqlite)
│   │   ├── models/        # Tipos de dominio + mapeo fila↔dominio por tabla
│   │   ├── repositories/  # Acceso a datos (capa de persistencia)
│   │   ├── services/      # Lógica de negocio y control de propiedad (ownership)
│   │   ├── controllers/   # Adaptadores HTTP
│   │   ├── routes/        # Definición de endpoints (auth, projects, tasks, subtasks, tags)
│   │   ├── middleware/     # Validación (zod), requireAuth (sesión), manejo de errores
│   │   ├── errors/         # Jerarquía de errores de dominio
│   │   ├── openapi/        # Especificación OpenAPI + loader
│   │   └── app.ts / server.ts
│   ├── tests/
│   │   ├── unit/           # Servicios/migrator con repositorio mockeado
│   │   ├── integration/    # Endpoints reales vía supertest
│   │   └── helpers/        # registerAndLogin (agent autenticado), resetDb
│   └── public/              # Build del cliente (generado, no versionado)
├── client/                 # Frontend en TypeScript + Vite + Preact/htm
│   └── src/
│       ├── api.ts           # Cliente HTTP tipado (auth, projects, tasks, subtasks, tags)
│       ├── app.ts            # Punto de entrada, monta AuthScreen o Dashboard
│       ├── state/            # Stores reactivos (@preact/signals): auth, projects, tasks, taskDetail
│       ├── components/       # Componentes Preact (htm, sin JSX/build step)
│       ├── theme.ts / font.ts  # Preferencias persistentes (localStorage)
│       └── toast.ts           # Notificaciones
├── Dockerfile               # Build multi-stage
├── docker-compose.yml
└── .github/workflows/ci.yml
```

**Flujo de una petición:** `route → middleware de validación (zod) + requireAuth → controller → service (reglas de negocio + propiedad) → repository (SQL) → base de datos`. Los errores de dominio (`NotFoundError`, `ValidationError`, `UnauthorizedError`, `ConflictError`) se lanzan en cualquier capa y se resuelven de forma centralizada en `errorHandler`. Las tareas siempre pertenecen a un proyecto, y un proyecto siempre pertenece a un usuario: el `service` verifica esa cadena de propiedad en cada operación y responde `404` (no `403`) ante un acceso cruzado entre usuarios, para no revelar la existencia de recursos ajenos.

### Decisiones de diseño

- **Persistencia con `node:sqlite`**: módulo nativo de Node 22+, evita dependencias nativas compiladas (`better-sqlite3`) que suelen dar problemas en Windows/CI. Es experimental (Node emite un aviso en consola), asumible para este proyecto.
- **Vite no reconoce aún `node:sqlite` como built-in**, así que `server/src/db/index.ts` lo carga con `createRequire` en vez de un `import` estático, evitando que el analizador de módulos de Vite/vitest falle en tests.
- **Migraciones versionadas** (`server/src/db/migrator.ts` + `db/migrations/`): cada migración es un módulo TS `{ version, name, up(db) }`, ejecutado dentro de una transacción y registrado en `schema_migrations`. Se eligió TS en vez de ficheros `.sql` para que compilen junto al resto del código sin tocar el script de copia de assets.
- **Sesiones server-side, no JWT**: el token de sesión se genera con `crypto.randomBytes` y se guarda hasheado (`sha256`) en la tabla `sessions`; la cookie es httpOnly y firmada (`cookie-parser` + `COOKIE_SECRET`). Se prefirió sobre JWT por ser más simple de revocar/expirar sin lógica de refresh tokens, adecuado para una SPA same-origin.
- **`bcryptjs` en vez de `bcrypt`/`argon2`**: es JS puro, sin binarios precompilados ni `node-gyp`, manteniendo la propiedad de "sin dependencias nativas extra" que ya tenía el proyecto con `node:sqlite`.
- **Frontend con Preact + htm, no vanilla ni un framework completo**: al crecer la superficie de UI (login, sidebar de proyectos, panel de detalle con subtareas/etiquetas) un `render()` manual sobre el DOM dejó de ser sostenible. `htm` usa *tagged template literals* en vez de JSX, por lo que no hace falta configurar `jsx` en Vite/tsconfig — el cambio de framework fue aditivo, no una migración de build tooling.
- **Estado con `@preact/signals`**: los stores (`state/*.ts`) son señales planas; los componentes que leen `.value` en su render se suscriben automáticamente, sin necesidad de un Context/Provider.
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

## Docker

```bash
COOKIE_SECRET=$(openssl rand -hex 32) docker compose up --build
```

`COOKIE_SECRET` es obligatorio (mínimo 16 caracteres): `server/src/config/env.ts` rechaza el arranque en `NODE_ENV=production` si falta o si sigue siendo el valor de desarrollo por defecto, ya que firma las cookies de sesión. Puedes definirlo en el entorno como arriba o en un fichero `.env` junto a `docker-compose.yml`.

Levanta la app en `http://localhost:3000` con la base de datos SQLite persistida en un volumen (`todo-data`). La imagen se construye en tres etapas (dependencias → build → runtime) para mantener la imagen final mínima y ejecuta el proceso con un usuario no root.

> El `Dockerfile` no necesitó cambios durante la reescritura multi-usuario: todas las dependencias nuevas (`bcryptjs`, `cookie-parser`, `preact`, `htm`, `@preact/signals`, herramientas de test del cliente) son paquetes JS puros sin pasos de compilación nativa, así que `npm ci`/`npm ci --omit=dev` las instalan igual que las que ya había. No se ha podido validar el build en este entorno de desarrollo por no tener Docker instalado; conviene ejecutar `docker compose up --build` una vez antes de confiar en él en producción.

## CI

`.github/workflows/ci.yml` ejecuta en cada push/PR: lint, typecheck, tests de servidor con cobertura, tests de cliente, build de ambos paquetes, y un build de la imagen Docker como verificación adicional.

## Variables de entorno (server)

Definidas y validadas con zod en `server/src/config/env.ts`:

| Variable | Default | Descripción |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development` \| `test` \| `production` |
| `PORT` | `3000` | Puerto HTTP |
| `DB_PATH` | `data/tasks.db` | Ruta del fichero SQLite (`:memory:` en tests) |
| `LOG_LEVEL` | `info` | Nivel de logging (pino) |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Ventana del rate limiter |
| `RATE_LIMIT_MAX` | `100` | Peticiones máximas por ventana e IP |
| `CORS_ORIGIN` | `*` | Origen permitido por CORS — **rechazado en `NODE_ENV=production`** (incompatible con cookies de sesión); especifica un origen concreto |
| `COOKIE_SECRET` | *(valor de desarrollo, inseguro)* | Firma las cookies de sesión — **obligatorio sobrescribirlo en producción** (mínimo 16 caracteres); el arranque falla si sigue siendo el valor por defecto |
| `SESSION_TTL_MS` | `604800000` (7 días) | Duración de una sesión desde el login |
| `AIRTABLE_TOKEN` | *(vacío — integración desactivada)* | Personal access token de Airtable (scope `data.records:write` sobre la base) |
| `AIRTABLE_BASE_ID` | *(vacío — integración desactivada)* | ID de la base de Airtable (empieza por `app…`) |
| `AIRTABLE_TABLE` | `Tasks` | Nombre de la tabla destino en la base |

## Integración con Airtable (opcional)

Si defines `AIRTABLE_TOKEN` y `AIRTABLE_BASE_ID`, aparece un botón de sincronización en la cabecera de la app que exporta todas las tareas del proyecto actual a Airtable con un clic (`POST /api/integrations/airtable/projects/:id/export`). La exportación usa *upsert* sobre el campo `Task ID`, así que re-exportar actualiza los registros existentes en lugar de duplicarlos.

Preparación (una sola vez):

1. Crea un [personal access token](https://airtable.com/create/tokens) con el scope `data.records:write` y acceso a tu base.
2. En la base, crea una tabla (por defecto `Tasks`) con estos campos: `Task ID` (texto, único), `Title` (texto), `Completed` (checkbox), `Priority` (texto o single select), `Due date` (fecha), `Tags` (texto), `Project` (texto) y `Created at` (texto o fecha).
3. Arranca el servidor con las variables: `AIRTABLE_TOKEN=pat… AIRTABLE_BASE_ID=app… npm start` (o añádelas a tu `.env`).

Decisiones de diseño: se eligió Airtable frente a Google Sheets porque su API REST funciona con un token simple (sin flujo OAuth ni credenciales de service account) y sin dependencias nuevas — se llama con el `fetch` nativo de Node. La integración es *opt-in* por variables de entorno: sin configurar, el endpoint responde `503` y el botón ni se muestra (el cliente consulta `GET /api/integrations` al arrancar). El servidor nunca expone el token al navegador, y los errores de Airtable se registran en el log del servidor sin reenviar su detalle al cliente.

> **Límite conocido:** las credenciales de Airtable son globales de la instancia, no por usuario. Todos los usuarios registrados exportan a la misma base (y por tanto pueden escribir en la base del operador), y las tareas de usuarios distintos conviven en la misma tabla. La integración está pensada para despliegues personales o de confianza; soportar multi-usuario real requeriría almacenar un token cifrado por usuario.

## Seguridad y fiabilidad

- Cabeceras de seguridad con `helmet`
- Rate limiting por IP con `express-rate-limit`
- Validación estricta de entrada con `zod` en cada endpoint mutante
- Sesiones con cookie httpOnly firmada; el token de sesión se guarda hasheado (`sha256`) en la base de datos, nunca en texto plano
- Contraseñas con `bcryptjs` (hash + salt); nunca se devuelven en las respuestas de la API
- Control de propiedad (ownership) en cada operación sobre proyectos/tareas/subtareas/etiquetas, con `404` uniforme ante acceso cruzado entre usuarios
- Limpieza de sesiones expiradas de forma perezosa (al usarlas) y periódica (cada hora)
- Apagado ordenado (`SIGINT`/`SIGTERM`) que cierra el servidor HTTP y la conexión SQLite antes de salir
- Logging estructurado con `pino` (formato legible en desarrollo, JSON en producción)

## Advertencias conocidas

- `npm audit` reporta vulnerabilidades moderadas/altas en `esbuild`/`vite`, limitadas al **servidor de desarrollo** de Vite (no afectan al build de producción ni al bundle servido). Se resolverán al actualizar a Vite 6/Vitest 3 cuando el ecosistema de plugins lo soporte sin cambios rotos.
- `node:sqlite` es una API experimental de Node; Node emite un `ExperimentalWarning` al arrancar. No afecta a la funcionalidad.
- `COOKIE_SECRET` tiene un valor por defecto pensado solo para desarrollo local. `server/src/config/env.ts` rechaza el arranque en `NODE_ENV=production` si no se sobrescribe (o si `CORS_ORIGIN` sigue en `*`), para no exponer cookies de sesión falsificables por defecto.
