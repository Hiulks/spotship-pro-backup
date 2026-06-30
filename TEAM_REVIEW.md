# Flonkstack Pro — Team Review Guide

## Repositories

| Repo | Purpose |
|------|---------|
| [flonkstack-pro](https://github.com/Hiulks/flonkstack-pro) | **Main** — active development, security-hardened |
| [flonkstack-pro-backup](https://github.com/Hiulks/flonkstack-pro-backup) | **Backup mirror** — same codebase snapshot for disaster recovery |

Local copies: `~/Documents/flonkstack-pro` and `~/Documents/flonkstack-pro-backup`

## What to review

### Security & auth (recent)
- Session JWT + API keys (`src/lib/auth.ts`, `src/lib/api-keys.ts`)
- Role-based access: owner vs member (`src/lib/rbac.ts`)
- Org-scoped queries / IDOR fixes (`src/lib/org-scope.ts`)
- USB portable keys (`src/lib/keys.ts`, `scripts/usb-keys-*.sh`, `scripts/luks-deploy.sh`)
- Security audit: `npm run security:audit`

### API surface
- Dashboard APIs: `/api/*` (session cookie)
- REST v1: `/api/v1/*` (session or `Bearer fs_...`)
- Public: `/api/public/[orgSlug]/*` (forms, calendar)
- Stripe webhook: `/api/stripe/webhook`

### Docs
- `docs/MANUAL-SETUP.md` — production setup, secrets, Bitwarden
- `.env.example` — all required variables (no secrets committed)

## Setup for reviewers

```bash
git clone https://github.com/Hiulks/flonkstack-pro.git
cd flonkstack-pro
cp .env.example .env
npm run keys:init          # optional: ~/.flonkstack/keys
npm run setup
npm run serve              # http://127.0.0.1:3000
npm run test:all
npm run security:audit
```

**Demo login:** `demo@flonkstack.io` / `demo1234` (change before production)

## Checklist

- [ ] Auth flows: login, register, logout, dashboard guard
- [ ] API v1 CRUD scoped to organization
- [ ] Public form/calendar submissions
- [ ] No `.env` or secrets in repo
- [ ] `npm run test:all` passes
- [ ] `npm run security:audit` — 0 errors

## Not in repo (by design)

- `.env`, `prisma/*.db`, `~/.flonkstack/keys/`, `data/outbox/*.json`
- Store production secrets in Bitwarden per `docs/MANUAL-SETUP.md`
