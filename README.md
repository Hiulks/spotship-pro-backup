# Flonkstack Pro

**Plataforma white-label para agencias** — embudos, CRM, automatizaciones, pagos y snapshots.

> Nombre del producto: **Flonkstack** (dominio `flonkstack.com` disponible al momento del deploy pack).

## Stack

React 19 · Next.js 16 · TypeScript · Tailwind v4 · Prisma · PostgreSQL · Stripe

## Quick Start (Docker — recomendado)

```bash
git clone <tu-repo>/flonkstack-pro.git
cd flonkstack-pro
cp .env.example .env
npm run docker:up          # web + postgres + cron
# http://localhost:3000
```

**Login demo:** `demo@flonkstack.io` / `demo1234`

## Quick Start (local sin Docker)

Requiere PostgreSQL 14+ en `localhost:5432`.

```bash
cp .env.example .env
npm run setup
npm run serve
```

## Deploy en producción

Guía completa para el equipo:

- **[docs/EQUIPO-DEPLOY-COMPLETO.md](docs/EQUIPO-DEPLOY-COMPLETO.md)** — Render, Railway, Docker, variables, seguridad, checklist

Opciones incluidas en el repo:

| Método | Archivo |
|--------|---------|
| Render (Blueprint) | `render.yaml` |
| Railway | `railway.toml` |
| Docker Compose | `docker-compose.yml` |

## Paquete descargable para el equipo

```bash
npm run deploy:pack
# Genera ../flonkstack-pro-deploy-YYYYMMDD.tar.gz
```

## Idiomas

Selector **EN | ES | PT** en login y sidebar.

## Test

```bash
npm run test:all
```

## License

MIT
