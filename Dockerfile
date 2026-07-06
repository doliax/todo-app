# syntax=docker/dockerfile:1

# ---- deps: instala todas las dependencias (incluye dev, necesarias para compilar) ----
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json ./server/package.json
COPY client/package.json ./client/package.json
RUN npm ci

# ---- build: compila server (TS -> JS) y client (Vite -> server/public) ----
FROM deps AS build
COPY . .
RUN npm run build

# ---- prod-deps: solo dependencias de producción (excluye devDependencies) ----
FROM node:22-alpine AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json ./server/package.json
COPY client/package.json ./client/package.json
RUN npm ci --omit=dev

# ---- runtime: imagen final mínima ----
FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    DB_PATH=/app/server/data/tasks.db

RUN addgroup -S app && adduser -S app -G app
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/server/package.json ./server/package.json
COPY --from=build /app/server/dist ./server/dist
COPY --from=build /app/server/public ./server/public

RUN mkdir -p /app/server/data && chown -R app:app /app/server/data
USER app

WORKDIR /app/server
EXPOSE 3000
VOLUME ["/app/server/data"]

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD node -e "fetch('http://localhost:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "dist/server.js"]
