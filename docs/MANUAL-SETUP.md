# Flonkstack Pro — Guía manual de configuración y despliegue en producción

> **Deploy PaaS (Render/Railway/Docker):** ver **[EQUIPO-DEPLOY-COMPLETO.md](./EQUIPO-DEPLOY-COMPLETO.md)** — guía descargable para el equipo con pasos completos.

Documentación extensiva para preparar, configurar y poner en vivo Flonkstack Pro de forma manual.  
Incluye variables de entorno, APIs, autenticación, usuarios, seguridad y checklist para Bitwarden.

---

## Tabla de contenidos

1. [Requisitos previos](#1-requisitos-previos)
2. [Clonar e instalar](#2-clonar-e-instalar)
3. [Archivo `.env` — todas las variables](#3-archivo-env--todas-las-variables)
4. [`.gitignore` — qué nunca subir a Git](#4-gitignore--qué-nunca-subir-a-git)
5. [Base de datos](#5-base-de-datos)
6. [Autenticación y autorización](#6-autenticación-y-autorización)
7. [APIs e integraciones](#7-apis-e-integraciones)
8. [Usuarios y datos demo](#8-usuarios-y-datos-demo)
9. [Seguridad en producción](#9-seguridad-en-producción)
10. [Despliegue en vivo (paso a paso)](#10-despliegue-en-vivo-paso-a-paso)
11. [Verificación post-despliegue](#11-verificación-post-despliegue)
12. [Almacenar secretos en Bitwarden](#12-almacenar-secretos-en-bitwarden)
13. [Idiomas (ES / PT)](#13-idiomas-es--pt)
14. [Solución de problemas](#14-solución-de-problemas)

---

## 1. Requisitos previos

| Herramienta | Versión mínima | Para qué |
|-------------|----------------|----------|
| Node.js | 20+ | Runtime |
| npm | 10+ | Dependencias |
| Git | 2.x | Código fuente |
| PostgreSQL | 14+ (producción) | Base de datos en vivo |
| Dominio + HTTPS | — | Cookies, Stripe webhooks |
| Cuenta Stripe | — | Pagos (opcional al inicio) |
| SMTP | — | Email real (opcional) |
| Twilio | — | SMS real (opcional) |

**Desarrollo local:** SQLite incluido (sin PostgreSQL).

---

## 2. Clonar e instalar

```bash
git clone https://github.com/Hiulks/flonkstack-pro.git
cd flonkstack-pro
cp .env.example .env
npm run setup          # install + DB + seed + build
npm run serve          # producción estable en http://127.0.0.1:3000
```

**Scripts útiles:**

| Comando | Uso |
|---------|-----|
| `npm run serve` | Producción local (recomendado) |
| `npm run dev` | Desarrollo con webpack (sin Turbopack) |
| `npm run test:all` | 45 dry-run + 8 flujos E2E |
| `npm run cron` | Jobs en background (backups, sync) |

**Login demo:** `demo@flonkstack.io` / `demo1234`

---

## 3. Archivo `.env` — todas las variables

Copia `.env.example` a `.env` y completa cada sección.

### 3.1 Core (obligatorio en producción)

```env
# Base de datos
# Desarrollo:  file:./dev.db
# Producción:  postgresql://USER:PASSWORD@HOST:5432/flonkstack?schema=public
DATABASE_URL="file:./dev.db"

# Secreto JWT — mínimo 32 caracteres aleatorios en producción
# Generar: openssl rand -base64 48
JWT_SECRET="change-me-in-production"

# URL pública exacta (con https en producción)
NEXT_PUBLIC_APP_URL="https://tu-dominio.com"
```

| Variable | Descripción | Producción |
|----------|-------------|------------|
| `DATABASE_URL` | Conexión Prisma | PostgreSQL obligatorio |
| `JWT_SECRET` | Firma de sesiones JWT | 48+ chars aleatorios |
| `NEXT_PUBLIC_APP_URL` | URL base pública | `https://...` |

### 3.2 Cookies

```env
# Auto: Secure solo si NEXT_PUBLIC_APP_URL empieza con https://
# Forzar manualmente:
# COOKIE_SECURE="true"   # solo HTTPS
# COOKIE_SECURE="false"  # HTTP local con npm start
```

### 3.3 Stripe (pagos)

```env
STRIPE_SECRET_KEY="sk_live_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_live_..."
```

**Configurar en Stripe Dashboard:**
1. Developers → API keys → copiar Secret y Publishable
2. Developers → Webhooks → Add endpoint: `https://tu-dominio.com/api/stripe/webhook`
3. Eventos: `checkout.session.completed`, `payment_intent.succeeded`, etc.
4. Copiar signing secret → `STRIPE_WEBHOOK_SECRET`

Sin keys: modo demo (pagos simulados).

### 3.4 Email (SMTP)

```env
SMTP_HOST="smtp.tu-proveedor.com"
SMTP_PORT="587"
SMTP_USER="noreply@tu-dominio.com"
SMTP_PASS="tu-password-smtp"
SMTP_FROM="noreply@tu-dominio.com"
SMTP_SECURE="false"
```

Sin SMTP: emails se guardan en `data/outbox/*.json` (simulado).

### 3.5 SMS (Twilio)

```env
TWILIO_ACCOUNT_SID="AC..."
TWILIO_AUTH_TOKEN="..."
TWILIO_FROM="+15551234567"
```

Sin Twilio: SMS simulados en outbox.

### 3.6 Puerto (opcional)

```env
PORT=3000
HOST=127.0.0.1
```

---

## 4. `.gitignore` — qué nunca subir a Git

El repositorio ya ignora:

```
.env
.env.local
.env.*.local
node_modules/
.next/
prisma/*.db
prisma/*.db-journal
data/outbox/*.json
```

**Nunca commitear:**
- `.env` con secretos reales
- Bases de datos SQLite (`dev.db`, `dev-pro.db`)
- API keys generadas en runtime
- Certificados `.pem`
- Backups de clientes con datos PII

**Sí commitear:**
- `.env.example` (sin valores reales)
- `prisma/schema.prisma`
- Código fuente

---

## 5. Base de datos

### Desarrollo (SQLite)

```bash
npm run db:setup    # push schema + seed
```

### Producción (PostgreSQL)

1. Crear base de datos:
   ```sql
   CREATE DATABASE flonkstack;
   CREATE USER flonkstack_user WITH PASSWORD 'password-seguro';
   GRANT ALL PRIVILEGES ON DATABASE flonkstack TO flonkstack_user;
   ```

2. En `.env`:
   ```env
   DATABASE_URL="postgresql://flonkstack_user:password-seguro@localhost:5432/flonkstack?schema=public"
   ```

3. Aplicar schema:
   ```bash
   npx prisma db push
   npm run db:seed    # solo primera vez o entorno demo
   ```

4. **Backups:** programar `pg_dump` diario o usar snapshots de Flonkstack (Dashboard → Snapshots → Export).

---

## 6. Autenticación y autorización

Flonkstack Pro usa **tres capas** de acceso:

### 6.1 Sesión web (dashboard)

| Aspecto | Detalle |
|---------|---------|
| Mecanismo | Cookie `flonkstack_session` (HttpOnly, JWT) |
| Duración | 7 días |
| Login | `POST /api/auth/login` `{ email, password }` |
| Logout | `POST /api/auth/logout` |
| Registro | `POST /api/auth/register` |

**Roles en `Membership`:**
- `owner` — control total de la organización
- `member` — acceso estándar (extensible)

**Flujo manual de primer usuario:**
1. Ir a `/register` o usar seed demo
2. Se crea `User` + `Organization` + `Membership` (owner)
3. Cookie de sesión se establece automáticamente

### 6.2 API Keys (REST v1)

Para integraciones servidor-a-servidor.

**Generar en UI:** Dashboard → Integrations → Generate API Key

**Usar:**
```bash
curl -H "Authorization: Bearer fs_abc123..." \
  https://tu-dominio.com/api/v1/contacts
```

| Detalle | Valor |
|---------|-------|
| Prefijo | `fs_` |
| Almacenamiento | Hash SHA-256 en DB (nunca el key plano) |
| Scope | Organización del key |

**Endpoints v1 principales:**
- `GET/POST /api/v1/contacts`
- `GET/POST /api/v1/opportunities`
- `GET/POST /api/v1/workflows`
- `GET/POST /api/v1/funnels`
- `GET/POST /api/v1/forms`
- Ver `src/lib/api-v1.ts` para lista completa

### 6.3 APIs públicas (sin auth)

Para formularios, embudos y calendarios embebidos:

| URL | Método |
|-----|--------|
| `/api/public/{orgSlug}/forms/{formSlug}` | POST |
| `/api/public/{orgSlug}/calendar/{calendarSlug}` | GET, POST |

Ejemplo: `POST /api/public/demo/forms/contact`

### 6.4 Webhooks salientes

Dashboard → Integrations → Add Webhook

Eventos: `lead.created`, `form.submitted`, `payment.received`, `workflow.completed`, etc.

Firma: header `X-Flonkstack-Signature`

### 6.5 Rate limiting

- Login/register: 15 intentos por IP por minuto
- Headers de seguridad en todas las rutas protegidas

---

## 7. APIs e integraciones

### 7.1 Middleware externo (opcional)

Repositorio: `flonkstack-middleware`

```bash
cd flonkstack-middleware
node server.js   # http://localhost:4000/webhook
```

En Flonkstack: Integrations → Webhook URL → `http://TU_SERVIDOR:4000/webhook`

### 7.2 Cron jobs

```bash
npm run cron   # terminal separado en producción
```

O con systemd/cron del SO cada minuto.

### 7.3 Stripe webhook

URL: `https://tu-dominio.com/api/stripe/webhook`  
Requiere `STRIPE_WEBHOOK_SECRET` en `.env`.

---

## 8. Usuarios y datos demo

### Seed automático (`npm run db:seed`)

| Campo | Valor |
|-------|-------|
| Email | `demo@flonkstack.io` |
| Password | `demo1234` |
| Org slug | `demo` |
| Formulario público | `/form/demo/contact` |
| Embudo | `/funnel/demo/lead-gen` |
| Calendario | `/calendar/demo/discovery-call` |

### Crear usuario de producción manualmente

1. **Opción A:** `/register` en la UI
2. **Opción B:** Cambiar password del demo y datos en DB
3. **Opción C:** Nuevo org via API después de tener sesión owner

**Importante:** Eliminar o cambiar credenciales demo antes de ir a clientes reales.

---

## 9. Seguridad en producción

### Checklist obligatorio

- [ ] `JWT_SECRET` ≥ 32 caracteres (`openssl rand -base64 48`)
- [ ] `NEXT_PUBLIC_APP_URL` con `https://`
- [ ] PostgreSQL con password fuerte
- [ ] `.env` fuera de Git
- [ ] HTTPS en reverse proxy (Nginx/Caddy/Cloudflare)
- [ ] Firewall: solo 80/443 públicos
- [ ] Rotar API keys periódicamente
- [ ] Desactivar cuenta demo o cambiar password
- [ ] Backups automáticos de DB

### Headers activos (middleware)

- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Strict-Transport-Security` (solo producción)

---

## 10. Despliegue en vivo (paso a paso)

### Opción A — VPS (Ubuntu)

```bash
# 1. Servidor
sudo apt update && sudo apt install -y nodejs npm postgresql nginx

# 2. Clonar
git clone https://github.com/Hiulks/flonkstack-pro.git
cd flonkstack-pro

# 3. Configurar
cp .env.example .env
nano .env   # completar DATABASE_URL, JWT_SECRET, NEXT_PUBLIC_APP_URL

# 4. Build
npm install
npx prisma db push
npm run build

# 5. Process manager
npm install -g pm2
pm2 start npm --name flonkstack -- start
pm2 start npm --name flonkstack-cron -- run cron
pm2 save && pm2 startup

# 6. Nginx reverse proxy
# /etc/nginx/sites-available/flonkstack
# proxy_pass http://127.0.0.1:3000;
# SSL con certbot
```

### Opción B — Docker

```bash
docker compose up -d
```

Ajustar `docker-compose.yml` con variables de entorno de producción.

### Opción C — Vercel / Railway / Render

1. Conectar repo GitHub
2. Variables de entorno desde panel (mismas que `.env`)
3. `DATABASE_URL` → PostgreSQL managed del proveedor
4. Build: `npm run build`
5. Start: `npm start`

---

## 11. Verificación post-despliegue

```bash
npm run test:all
```

**Manual:**
1. Login en `https://tu-dominio.com/login`
2. Dashboard carga stats
3. Enviar formulario público `/form/demo/contact`
4. Ver contacto en CRM
5. Exportar snapshot (20 secciones)
6. Probar API key: `curl -H "Authorization: Bearer fs_..." /api/v1/contacts`

---

## 12. Almacenar secretos en Bitwarden

Crear **carpeta** `Flonkstack Pro — Producción` con estos items:

| Item Bitwarden | Campos a guardar |
|----------------|------------------|
| Flonkstack — Core | `JWT_SECRET`, `DATABASE_URL`, `NEXT_PUBLIC_APP_URL` |
| Flonkstack — Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` |
| Flonkstack — SMTP | `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` |
| Flonkstack — Twilio | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` |
| Flonkstack — Admin | email admin, password, org slug |
| Flonkstack — API Keys | keys generadas (una nota por cliente/integración) |
| Flonkstack — Servidor | IP, SSH user, puertos, paths de deploy |

**Plantilla de nota segura:**
```
Proyecto: Flonkstack Pro
Entorno: Producción
URL: https://...
Deploy path: /var/www/flonkstack-pro
PM2: flonkstack, flonkstack-cron
DB: PostgreSQL flonkstack @ host:5432
Última rotación JWT: YYYY-MM-DD
```

**Nunca** pegar secretos en Slack, email o issues de GitHub.

---

## 13. Idiomas (ES / PT)

Selector **EN | ES | PT** en:
- Página de login (esquina superior)
- Sidebar del dashboard (pie)

Traduce: login, navegación, overview del dashboard.  
Persistencia: `localStorage` key `flonkstack_locale`.  
Detección automática del navegador en primer visita.

Archivos de traducción:
- `src/lib/i18n/locales/en.ts`
- `src/lib/i18n/locales/es.ts` (español latinoamérica)
- `src/lib/i18n/locales/pt.ts` (portugués brasileño)

---

## 14. Solución de problemas

| Problema | Solución |
|----------|----------|
| Página no carga | `npm run serve` — usar `127.0.0.1` no `localhost` |
| Login OK pero vuelve a login | Verificar `NEXT_PUBLIC_APP_URL` coincide con URL real; HTTPS + cookies |
| Turbopack crash en dev | Usar `npm run dev` (webpack) o `npm run serve` |
| Puerto 3000 ocupado | `npm run serve` mata proceso stale automáticamente |
| Email no llega | Revisar SMTP_* o `data/outbox/` |
| API 401 | Regenerar API key o re-login |
| DB vacía | `npm run db:seed` |

---

## Repos relacionados

- [flonkstack-pro](https://github.com/Hiulks/flonkstack-pro) — Esta plataforma
- [flonkstack-middleware](https://github.com/Hiulks/flonkstack-middleware) — Webhook receiver
- [flonkstack-agency-toolkit](https://github.com/Hiulks/flonkstack-agency-toolkit) — Scripts de agencia

---

**Licencia:** MIT
