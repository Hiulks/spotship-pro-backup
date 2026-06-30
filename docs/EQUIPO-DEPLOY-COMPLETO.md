# Flonkstack Pro — Guía completa de deploy para el equipo

**Versión:** 1.0 · **Producto:** Flonkstack Pro  
**Nombre elegido:** `flonkstack` — dominio `flonkstack.com` sin registrar (verificado NXDOMAIN), org GitHub/npm disponible.

Documento descargable para distribuir al equipo. Acompaña el paquet generado con `npm run deploy:pack`.

---

## Tabla de contenidos

1. [Resumen ejecutivo](#1-resumen-ejecutivo)
2. [Qué incluye el hosting vs qué configura el equipo](#2-qué-incluye-el-hosting-vs-qué-configura-el-equipo)
3. [Requisitos previos](#3-requisitos-previos)
4. [Copia limpia y repo nuevo (staging)](#4-copia-limpia-y-repo-nuevo-staging)
5. [Variables de entorno completas](#5-variables-de-entorno-completas)
6. [Opción A — Render (recomendada para empezar)](#6-opción-a--render-recomendada-para-empezar)
7. [Opción B — Railway](#7-opción-b--railway)
8. [Opción C — Docker Compose (VPS o local)](#8-opción-c--docker-compose-vps-o-local)
9. [Cron jobs (backups automáticos)](#9-cron-jobs-backups-automáticos)
10. [Base de datos PostgreSQL](#10-base-de-datos-postgresql)
11. [Autenticación y API keys](#11-autenticación-y-api-keys)
12. [Stripe, email y SMS](#12-stripe-email-y-sms)
13. [Seguridad en producción — checklist](#13-seguridad-en-producción--checklist)
14. [Verificación post-deploy](#14-verificación-post-deploy)
15. [Secretos en Bitwarden (plantilla)](#15-secretos-en-bitwarden-plantilla)
16. [Arquitectura](#16-arquitectura)
17. [Solución de problemas](#17-solución-de-problemas)
18. [Glosario de nombres (rebrand)](#18-glosario-de-nombres-rebrand)

---

## 1. Resumen ejecutivo

Flonkstack Pro es una app **Next.js 16** con API routes, **Prisma** y **PostgreSQL**. Para producción necesitas:

| Componente | Dónde corre |
|------------|-------------|
| App web + APIs | Render / Railway / Docker |
| PostgreSQL | Addon del proveedor o contenedor `db` |
| Cron worker | Servicio cron del proveedor **o** `npm run cron` en contenedor |

**No uses SQLite en producción.** El schema Prisma ya está configurado para PostgreSQL.

**Login demo (solo staging):** `demo@flonkstack.io` / `demo1234`  
**Cambiar o desactivar antes de clientes reales.**

---

## 2. Qué incluye el hosting vs qué configura el equipo

### Incluido por Render / Railway / similares

| Capa | Detalle |
|------|---------|
| HTTPS / TLS | Certificados automáticos |
| Red aislada | Firewall del proveedor |
| DDoS básico | CDN / edge del proveedor |
| PostgreSQL managed | Backups, cifrado en reposo (según plan) |
| Variables de entorno | Panel seguro para secretos |
| Logs y métricas | Dashboard del servicio |
| Deploy desde Git | Push → build → deploy |

### Responsabilidad del equipo

| Item | Acción |
|------|--------|
| `JWT_SECRET` | Generar 48+ chars aleatorios |
| `CRON_SECRET` | Generar 32+ chars; proteger endpoint `/api/cron/tick` |
| `ALLOW_OPEN_REGISTRATION` | `false` en producción |
| Cuenta demo | Cambiar password o eliminar |
| Stripe webhook secret | Configurar en Stripe Dashboard |
| SMTP / Twilio | Credenciales reales para email/SMS |
| Dominio custom | Apuntar DNS al servicio |
| Rotación de API keys | Política interna del equipo |

---

## 3. Requisitos previos

| Herramienta | Versión | Uso |
|-------------|---------|-----|
| Node.js | 20+ | Build local |
| npm | 10+ | Dependencias |
| Git | 2.x | Repo |
| Cuenta Render o Railway | — | Deploy PaaS |
| Dominio (opcional) | — | `flonkstack.com` u otro |

---

## 4. Copia limpia y repo nuevo (staging)

**Siempre probar en staging antes de producción.**

```bash
# Copia sin basura local
cp -r flonkstack-pro flonkstack-pro-staging
cd flonkstack-pro-staging
rm -rf node_modules .next .env prisma/*.db prisma/*.db-journal data/outbox .git .vercel

# Repo nuevo
git init
git add .
git commit -m "Flonkstack Pro — staging deploy"

# Crear repo privado en GitHub y push
gh repo create flonkstack-pro-staging --private --source=. --push
```

**No subir nunca:** `.env`, bases SQLite, claves USB, `data/outbox/*.json`.

### Paquete tarball para el equipo

Desde el repo principal:

```bash
npm run deploy:pack
# → ../flonkstack-pro-deploy-YYYYMMDD.tar.gz
```

Enviar el `.tar.gz` + este documento al equipo.

---

## 5. Variables de entorno completas

Copiar de `.env.example`. Todas las variables:

### Core (obligatorio)

```env
DATABASE_URL="postgresql://USER:PASS@HOST:5432/flonkstack?schema=public"
JWT_SECRET="<openssl rand -base64 48>"
NEXT_PUBLIC_APP_URL="https://tu-app.onrender.com"
KEYS_FROM_USB="false"
CRON_SECRET="<openssl rand -base64 32>"
ALLOW_OPEN_REGISTRATION="false"
```

| Variable | Descripción |
|----------|-------------|
| `DATABASE_URL` | Connection string PostgreSQL del addon |
| `JWT_SECRET` | Firma JWT sesiones (32+ chars) |
| `NEXT_PUBLIC_APP_URL` | URL pública exacta con `https://` |
| `KEYS_FROM_USB` | Siempre `false` en PaaS |
| `CRON_SECRET` | Auth para `POST /api/cron/tick` |
| `ALLOW_OPEN_REGISTRATION` | `false` en prod |

### Stripe (opcional)

```env
STRIPE_SECRET_KEY="sk_live_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_..."
```

Webhook URL: `https://TU-DOMINIO/api/stripe/webhook`

### SMTP (opcional)

```env
SMTP_HOST="smtp.proveedor.com"
SMTP_PORT="587"
SMTP_USER="noreply@tudominio.com"
SMTP_PASS="..."
SMTP_FROM="noreply@tudominio.com"
SMTP_SECURE="false"
```

Sin SMTP: emails se intentan guardar en `data/outbox/` (no persistente en serverless).

### Twilio (opcional)

```env
TWILIO_ACCOUNT_SID="AC..."
TWILIO_AUTH_TOKEN="..."
TWILIO_FROM="+1..."
```

### Generar secretos

```bash
openssl rand -base64 48   # JWT_SECRET
openssl rand -base64 32   # CRON_SECRET
```

---

## 6. Opción A — Render (recomendada para empezar)

El repo incluye `render.yaml` (Blueprint).

### Paso a paso

1. **Crear cuenta** en [render.com](https://render.com)
2. **New → Blueprint** → conectar repo GitHub `flonkstack-pro-staging`
3. Render detecta `render.yaml` y crea:
   - `flonkstack-db` (PostgreSQL)
   - `flonkstack-web` (Next.js)
   - `flonkstack-cron` (cron cada minuto)
4. En el servicio **web**, setear manualmente:
   - `NEXT_PUBLIC_APP_URL` = URL que Render asigna (ej. `https://flonkstack-web.onrender.com`)
5. **Redeploy** el servicio web después de setear la URL
6. Primer deploy ejecuta `prisma db push` en build — schema aplicado automáticamente

### Seed demo (solo staging)

En Render Shell del servicio web:

```bash
npx tsx prisma/seed.ts
```

### Dominio custom

Render Dashboard → web service → Settings → Custom Domains → agregar `app.flonkstack.com`  
Actualizar `NEXT_PUBLIC_APP_URL` y redeploy.

### Plan free — limitaciones

- Spin-down por inactividad (~15 min cold start)
- PostgreSQL free expira a los 90 días (migrar a plan paid o exportar DB)

---

## 7. Opción B — Railway

El repo incluye `railway.toml`.

### Paso a paso

1. [railway.app](https://railway.app) → New Project → Deploy from GitHub
2. Seleccionar repo
3. **Add Plugin → PostgreSQL** — Railway inyecta `DATABASE_URL`
4. Variables en el servicio web:

   ```env
   JWT_SECRET=<generado>
   CRON_SECRET=<generado>
   NEXT_PUBLIC_APP_URL=https://<tu-dominio-railway>.up.railway.app
   KEYS_FROM_USB=false
   ALLOW_OPEN_REGISTRATION=false
   ```

5. **Settings → Deploy → Start Command:**
   ```
   npx prisma db push && npm start
   ```

6. **Cron worker** — crear segundo servicio en el mismo proyecto:
   - Mismo repo
   - Start command: `npm run cron`
   - Mismas env vars (`DATABASE_URL`, `JWT_SECRET`, `CRON_SECRET`)
   - Sin dominio público

   **Alternativa:** cron externo (cron-job.org) que haga:
   ```bash
   curl -X POST -H "Authorization: Bearer $CRON_SECRET" \
     https://TU-URL/api/cron/tick
   ```

7. Seed: Railway shell → `npx tsx prisma/seed.ts`

---

## 8. Opción C — Docker Compose (VPS o local)

Para VPS propio o prueba local completa.

```bash
cp .env.example .env
# Editar JWT_SECRET y CRON_SECRET en .env
npm run docker:up
```

Levanta tres servicios:

| Servicio | Puerto | Función |
|----------|--------|---------|
| `db` | 5432 | PostgreSQL 16 |
| `web` | 3000 | App Next.js |
| `cron` | — | Worker cada 60s |

```bash
npm run docker:logs    # ver logs web
npm run docker:down    # parar todo
```

### VPS con Docker

```bash
# En servidor Ubuntu
sudo apt update && sudo apt install -y docker.io docker-compose-plugin
git clone <repo> /opt/flonkstack-pro
cd /opt/flonkstack-pro
cp .env.example .env
nano .env   # secretos de producción
docker compose up -d --build
```

Poner **Nginx/Caddy** delante con HTTPS apuntando a `:3000`.

---

## 9. Cron jobs (backups automáticos)

### Modo A — Worker persistente (`npm run cron`)

Usado en Docker Compose servicio `cron` y Railway worker.

Poll cada 60 segundos; ejecuta jobs activos según schedule.

### Modo B — HTTP tick (Render Cron)

Endpoint: `POST /api/cron/tick`

Headers:
```
Authorization: Bearer <CRON_SECRET>
```

Respuesta:
```json
{ "ok": true, "data": { "ran": 2, "results": [...] } }
```

Render Cron en `render.yaml` llama este endpoint cada minuto.

### Modo C — Manual desde dashboard

Login → Dashboard → Cron → "Run all" (`POST /api/cron` con sesión).

### Schedules soportados

| Schedule | Comportamiento |
|----------|----------------|
| `every_5_minutes` | Cada 5 min desde lastRun |
| `hourly` | Cada hora |
| `daily` | Cada 24h |

---

## 10. Base de datos PostgreSQL

### Schema

Prisma provider: `postgresql` en `prisma/schema.prisma`.

### Aplicar schema

```bash
npx prisma db push        # staging / primera vez
npm run db:seed           # datos demo (solo staging)
```

### Backups

- **Render/Railway:** backups del addon según plan
- **Manual:** Dashboard → Snapshots → Export JSON
- **pg_dump:** `pg_dump $DATABASE_URL > backup.sql`

### Migración desde SQLite (si tenían dev local)

1. Exportar snapshots desde instancia vieja
2. Deploy PostgreSQL nuevo
3. Importar vía dashboard o seed

---

## 11. Autenticación y API keys

### Sesión web

| Item | Valor |
|------|-------|
| Cookie | `flonkstack_session` |
| Login | `POST /api/auth/login` |
| Duración | 7 días |

### API keys REST v1

Prefijo: `fs_` (ej. `fs_a1b2c3...`)

```bash
curl -H "Authorization: Bearer fs_..." \
  https://TU-DOMINIO/api/v1/contacts
```

Generar en: Dashboard → Integrations → Generate API Key

### Webhooks salientes

Header de firma: `X-Flonkstack-Signature`

### APIs públicas (sin auth)

- `POST /api/public/{orgSlug}/forms/{formSlug}`
- `GET|POST /api/public/{orgSlug}/calendar/{calendarSlug}`

---

## 12. Stripe, email y SMS

### Stripe

1. Dashboard Stripe → Developers → API keys
2. Webhook endpoint: `https://TU-DOMINIO/api/stripe/webhook`
3. Eventos: `checkout.session.completed`, `payment_intent.succeeded`
4. Copiar signing secret → `STRIPE_WEBHOOK_SECRET`

Sin keys: modo demo (pagos simulados).

### Email SMTP

Configurar `SMTP_*` en panel del hosting. Recomendado en producción (Resend, SendGrid, Amazon SES, etc.).

### SMS Twilio

Configurar `TWILIO_*` o SMS queda simulado.

---

## 13. Seguridad en producción — checklist

### Antes del go-live

- [ ] `JWT_SECRET` ≥ 32 chars aleatorios
- [ ] `CRON_SECRET` ≥ 32 chars aleatorios
- [ ] `NEXT_PUBLIC_APP_URL` = URL real con `https://`
- [ ] `ALLOW_OPEN_REGISTRATION=false`
- [ ] `KEYS_FROM_USB=false`
- [ ] Password demo cambiado o cuenta eliminada
- [ ] `.env` no está en Git
- [ ] Stripe webhook secret configurado (si usan pagos)
- [ ] SMTP configurado (si usan email)
- [ ] Dominio custom + HTTPS verificado

### Auditoría local

```bash
npm run security:audit
```

### Headers de seguridad

Activos en `src/middleware.ts`: X-Frame-Options, nosniff, HSTS (prod), rate limit en login.

---

## 14. Verificación post-deploy

### Automática (contra URL de staging)

```bash
BASE_URL=https://tu-staging.onrender.com npm run test:all
```

### Manual

1. [ ] `GET /login` → 200
2. [ ] Login `demo@flonkstack.io` / `demo1234`
3. [ ] Dashboard carga estadísticas
4. [ ] Formulario público `/form/demo/contact` → enviar → contacto en CRM
5. [ ] Export snapshot JSON
6. [ ] Generar API key → `curl` a `/api/v1/contacts`
7. [ ] `POST /api/cron/tick` con `CRON_SECRET` → 200

---

## 15. Secretos en Bitwarden (plantilla)

Carpeta: **Flonkstack Pro — Producción**

| Item | Campos |
|------|--------|
| Flonkstack — Core | `JWT_SECRET`, `DATABASE_URL`, `NEXT_PUBLIC_APP_URL`, `CRON_SECRET` |
| Flonkstack — Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` |
| Flonkstack — SMTP | `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` |
| Flonkstack — Twilio | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` |
| Flonkstack — Admin | email admin, password, org slug |
| Flonkstack — Hosting | Render/Railway URL, servicio web, servicio cron, región |

Plantilla de nota:

```
Proyecto: Flonkstack Pro
Entorno: Staging / Producción
URL: https://...
Proveedor: Render | Railway | VPS
DB: PostgreSQL flonkstack @ host:5432
Cron: flonkstack-cron | /api/cron/tick
Última rotación JWT: YYYY-MM-DD
```

---

## 16. Arquitectura

```
┌─────────────────────────────────────────────────────────┐
│                    Render / Railway                      │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────────┐  │
│  │  Web Service │  │  PostgreSQL  │  │ Cron Worker   │  │
│  │  Next.js 16  │──│   Addon      │  │ o HTTP tick   │  │
│  │  :443 HTTPS  │  │              │  │ cada 1 min    │  │
│  └──────┬───────┘  └──────────────┘  └───────┬───────┘  │
└─────────┼────────────────────────────────────┼──────────┘
          │                                    │
          ▼                                    ▼
    Usuarios / API                      Jobs: backup,
    Stripe webhooks                     sync, cleanup
```

### Flujo de deploy

```
Git push → Build (prisma generate + next build)
         → prisma db push (schema)
         → npm start
         → Health check /login
```

---

## 17. Solución de problemas

| Problema | Causa probable | Solución |
|----------|----------------|----------|
| Build falla Prisma | `DATABASE_URL` missing en build | Setear en Render/Railway antes del deploy |
| Login OK → vuelve a login | `NEXT_PUBLIC_APP_URL` incorrecta | Debe coincidir exactamente con URL del browser |
| 503 en `/api/cron/tick` | `CRON_SECRET` débil o vacío | Generar secret 32+ chars |
| Email no llega | Sin SMTP | Configurar `SMTP_*`; outbox no persiste en PaaS |
| Cold start lento | Plan free Render | Normal; upgrade o keep-alive externo |
| API 401 | API key inválida | Regenerar key (`fs_` prefix) |
| DB vacía | Sin seed | `npx tsx prisma/seed.ts` en shell |

---

## 18. Glosario de nombres (rebrand)

Referencia del rename desde el código original:

| Antes | Ahora |
|-------|-------|
| SpotShip Pro | Flonkstack Pro |
| spotship-pro | flonkstack-pro |
| spotship_session | flonkstack_session |
| SPOTSHIP_KEYS_DIR | FLONKSTACK_KEYS_DIR |
| ~/.spotship/keys | ~/.flonkstack/keys |
| demo@spotship.io | demo@flonkstack.io |
| API key prefix `ss_` | `fs_` |
| X-SpotShip-Signature | X-Flonkstack-Signature |
| spotship_locale | flonkstack_locale |

---

## Comandos rápidos de referencia

```bash
# Local Docker
npm run docker:up

# Setup manual
cp .env.example .env && npm run setup

# Tests
BASE_URL=https://staging.example.com npm run test:all

# Paquete para equipo
npm run deploy:pack

# Cron manual HTTP
curl -X POST -H "Authorization: Bearer $CRON_SECRET" \
  "$NEXT_PUBLIC_APP_URL/api/cron/tick"
```

---

**Licencia:** MIT · **Flonkstack Pro** — documento interno de deploy.
