#!/usr/bin/env bash
# Create a downloadable tarball for the team (code + deploy docs, no secrets).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STAMP="$(date +%Y%m%d)"
OUT="${ROOT}/../flonkstack-pro-deploy-${STAMP}.tar.gz"

cd "$ROOT/.."
tar czf "$OUT" \
  --exclude='node_modules' \
  --exclude='.next' \
  --exclude='.env' \
  --exclude='.env.local' \
  --exclude='prisma/*.db' \
  --exclude='prisma/*.db-journal' \
  --exclude='data/outbox' \
  --exclude='.git' \
  --exclude='.vercel' \
  -C "$(basename "$ROOT")" .

echo ""
echo "=== Deploy pack ready ==="
echo "File: $OUT"
echo "Size: $(du -h "$OUT" | cut -f1)"
echo ""
echo "Share with team + docs/EQUIPO-DEPLOY-COMPLETO.md"
