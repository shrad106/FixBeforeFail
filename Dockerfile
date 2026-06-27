# ── Stage 1: build ────────────────────────────────────────────────────────────
FROM node:20-alpine AS base
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY backend/ ./backend/
COPY frontend/ ./frontend/

# ── Stage 2: run ──────────────────────────────────────────────────────────────
FROM node:20-alpine
WORKDIR /app

COPY --from=base /app /app

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["node", "backend/server.js"]
