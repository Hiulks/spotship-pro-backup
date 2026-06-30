#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "=== Flonkstack Setup ==="

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example"
fi

if ! echo "${DATABASE_URL:-}" | grep -q '^postgresql://'; then
  echo ""
  echo "WARNING: DATABASE_URL must be PostgreSQL."
  echo "  Option A: npm run docker:up   (starts Postgres + app)"
  echo "  Option B: set DATABASE_URL in .env to your Postgres instance"
  echo ""
fi

echo "Installing dependencies..."
npm install

echo "Setting up database..."
npx prisma db push --accept-data-loss 2>/dev/null || npx prisma db push
npm run db:seed

echo "Building..."
npm run build

echo ""
echo "=== Setup Complete ==="
echo "Docker: npm run docker:up"
echo "Start:  npm run serve"
echo "Login:  demo@flonkstack.io / demo1234"
echo "Deploy: docs/EQUIPO-DEPLOY-COMPLETO.md"
echo ""
