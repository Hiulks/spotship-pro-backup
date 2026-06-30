#!/usr/bin/env bash
# Backup Flonkstack keys from USB or home to encrypted archive.
# Usage: ./scripts/usb-keys-backup.sh [keys-dir] [backup-dir]
set -euo pipefail

KEYS_DIR="${1:-${FLONKSTACK_KEYS_DIR:-$HOME/.flonkstack/keys}}"
BACKUP_DIR="${2:-${FLONKSTACK_KEYS_BACKUP:-$HOME/backups/flonkstack-keys}}"
STAMP=$(date +%Y%m%d-%H%M%S)

if [[ ! -d "$KEYS_DIR" ]]; then
  echo "Keys directory not found: $KEYS_DIR" >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"
ARCHIVE="$BACKUP_DIR/flonkstack-keys-$STAMP.tar.gz"

tar -czf "$ARCHIVE" -C "$(dirname "$KEYS_DIR")" "$(basename "$KEYS_DIR")"
chmod 600 "$ARCHIVE"

# Optional GPG encrypt if gpg available
if command -v gpg >/dev/null 2>&1; then
  gpg --symmetric --cipher-algo AES256 -o "$ARCHIVE.gpg" "$ARCHIVE"
  rm -f "$ARCHIVE"
  echo "[backup] Encrypted: $ARCHIVE.gpg"
else
  echo "[backup] $ARCHIVE (install gpg for encrypted backup)"
fi

echo "Store backup in Bitwarden Secure Notes or offline safe."
