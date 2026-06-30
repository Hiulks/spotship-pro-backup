#!/usr/bin/env bash
# Initialize Flonkstack secrets on USB or home keys directory.
# Usage: ./scripts/usb-keys-init.sh [/path/to/keys]
set -euo pipefail

KEYS_DIR="${1:-${FLONKSTACK_KEYS_DIR:-$HOME/.flonkstack/keys}}"
BACKUP_DIR="${FLONKSTACK_KEYS_BACKUP:-$HOME/backups/flonkstack-keys}"

mkdir -p "$KEYS_DIR" "$BACKUP_DIR"
chmod 700 "$KEYS_DIR" "$BACKUP_DIR"

gen_secret() {
  openssl rand -hex 32
}

for file in jwt.secret cron.secret stripe.secret stripe-webhook.secret; do
  target="$KEYS_DIR/$file"
  if [[ -f "$target" ]]; then
    echo "[skip] $target already exists"
  else
    gen_secret > "$target"
    chmod 600 "$target"
    echo "[created] $target"
  fi
done

# Encrypted backup tarball (password = your LUKS/USB passphrase at deploy time)
STAMP=$(date +%Y%m%d-%H%M%S)
ARCHIVE="$BACKUP_DIR/flonkstack-keys-$STAMP.tar.gz"
tar -czf "$ARCHIVE" -C "$(dirname "$KEYS_DIR")" "$(basename "$KEYS_DIR")"
chmod 600 "$ARCHIVE"
echo "[backup] $ARCHIVE"
echo ""
echo "Keys directory: $KEYS_DIR"
echo "Set in .env:"
echo "  KEYS_FROM_USB=true"
echo "  FLONKSTACK_KEYS_DIR=$KEYS_DIR"
echo ""
echo "Copy keys to USB: mount LUKS volume, then:"
echo "  cp -a $KEYS_DIR/* /mnt/usb/flonkstack-keys/"
