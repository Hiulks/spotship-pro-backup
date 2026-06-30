import fs from "fs";
import path from "path";

const DEFAULT_HOME_KEYS = path.join(process.env.HOME || "/home/flonkstack", ".flonkstack", "keys");

const USB_CANDIDATES = [
  "/media/flonkstack/keys",
  "/mnt/usb/flonkstack-keys",
  "/run/media/flonkstack/keys",
  DEFAULT_HOME_KEYS,
];

export function resolveKeysDir(): string {
  if (process.env.FLONKSTACK_KEYS_DIR) return process.env.FLONKSTACK_KEYS_DIR;
  for (const dir of USB_CANDIDATES) {
    if (fs.existsSync(path.join(dir, "jwt.secret"))) return dir;
  }
  return DEFAULT_HOME_KEYS;
}

export function loadSecretFile(filename: string): string | null {
  const filePath = path.join(resolveKeysDir(), filename);
  try {
    if (fs.existsSync(filePath)) {
      return fs.readFileSync(filePath, "utf8").trim();
    }
  } catch {
    /* unreadable mount */
  }
  return null;
}

/** Load secrets from USB/home keys dir before env validation (when KEYS_FROM_USB=true). */
export function hydrateSecretsFromKeysDir(): void {
  const enabled = process.env.KEYS_FROM_USB !== "false";
  if (!enabled) return;

  const jwt = loadSecretFile("jwt.secret");
  if (jwt) process.env.JWT_SECRET = jwt;

  const cron = loadSecretFile("cron.secret");
  if (cron) process.env.CRON_SECRET = cron;

  const stripe = loadSecretFile("stripe.secret");
  if (stripe && !process.env.STRIPE_SECRET_KEY) process.env.STRIPE_SECRET_KEY = stripe;

  const webhook = loadSecretFile("stripe-webhook.secret");
  if (webhook && !process.env.STRIPE_WEBHOOK_SECRET) process.env.STRIPE_WEBHOOK_SECRET = webhook;
}

export function keysDirStatus(): { dir: string; files: string[]; mounted: boolean } {
  const dir = resolveKeysDir();
  let files: string[] = [];
  try {
    if (fs.existsSync(dir)) files = fs.readdirSync(dir).filter((f) => !f.startsWith("."));
  } catch {
    /* ignore */
  }
  return { dir, files, mounted: fs.existsSync(dir) };
}
