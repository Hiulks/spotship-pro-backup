#!/usr/bin/env bash
# LUKS fast-deploy helper — prepare USB for on-the-go Flonkstack deploy.
# Requires: cryptsetup, root for luksFormat (run once per USB).
#
# Usage:
#   sudo ./scripts/luks-deploy.sh format /dev/sdX1   # ONE-TIME
#   ./scripts/luks-deploy.sh mount /dev/sdX1       # unlock + mount
#   ./scripts/luks-deploy.sh deploy                # copy keys + start app
set -euo pipefail

MAPPER_NAME="flonkstack_usb"
MOUNT_POINT="${FLONKSTACK_USB_MOUNT:-/mnt/usb/flonkstack-keys}"
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

cmd="${1:-help}"

case "$cmd" in
  format)
    DEV="${2:?Device required e.g. /dev/sdb1}"
    echo "WARNING: This erases $DEV. Press Ctrl+C to abort, Enter to continue."
    read -r
    cryptsetup luksFormat "$DEV"
    cryptsetup luksOpen "$DEV" "$MAPPER_NAME"
    mkfs.ext4 "/dev/mapper/$MAPPER_NAME"
    cryptsetup luksClose "$MAPPER_NAME"
    echo "LUKS formatted. Run: $0 mount $DEV"
    ;;
  mount)
    DEV="${2:?Device required}"
    sudo mkdir -p "$MOUNT_POINT"
    sudo cryptsetup luksOpen "$DEV" "$MAPPER_NAME"
    sudo mount "/dev/mapper/$MAPPER_NAME" "$MOUNT_POINT"
    sudo chown -R "$USER:$USER" "$MOUNT_POINT"
    echo "Mounted at $MOUNT_POINT"
    ;;
  umount)
    sudo umount "$MOUNT_POINT" 2>/dev/null || true
    sudo cryptsetup luksClose "$MAPPER_NAME" 2>/dev/null || true
    echo "Unmounted and closed"
    ;;
  deploy)
    KEYS_SRC="${FLONKSTACK_KEYS_DIR:-$HOME/.flonkstack/keys}"
    if [[ ! -d "$KEYS_SRC" ]]; then
      bash "$PROJECT_DIR/scripts/usb-keys-init.sh"
      KEYS_SRC="$HOME/.flonkstack/keys"
    fi
    TARGET="${MOUNT_POINT}"
    if mountpoint -q "$TARGET" 2>/dev/null; then
      mkdir -p "$TARGET"
      cp -a "$KEYS_SRC/." "$TARGET/"
      chmod 600 "$TARGET"/*
      export FLONKSTACK_KEYS_DIR="$TARGET"
      export KEYS_FROM_USB=true
      echo "Keys deployed to $TARGET"
    else
      export FLONKSTACK_KEYS_DIR="$KEYS_SRC"
      export KEYS_FROM_USB=true
      echo "USB not mounted — using $KEYS_SRC"
    fi
    cd "$PROJECT_DIR"
    npm run serve
    ;;
  help|*)
    echo "Commands: format | mount | umount | deploy"
    ;;
esac
