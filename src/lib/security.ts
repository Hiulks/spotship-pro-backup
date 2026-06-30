const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(
  key: string,
  limit = 20,
  windowMs = 60_000
): { ok: boolean; retryAfterSec?: number } {
  const now = Date.now();
  const entry = buckets.get(key);

  if (!entry || now > entry.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true };
  }

  if (entry.count >= limit) {
    return { ok: false, retryAfterSec: Math.ceil((entry.resetAt - now) / 1000) };
  }

  entry.count += 1;
  return { ok: true };
}

export function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") || "unknown";
}

const WEAK_SECRETS = new Set([
  "",
  "dev-secret",
  "change-me-in-production",
  "change-me-in-production-min-32-chars",
  "flonkstack-dev-secret-change-in-production",
]);

export function isWeakSecret(value: string | undefined): boolean {
  if (!value) return true;
  if (value.length < 32) return true;
  if (WEAK_SECRETS.has(value)) return true;
  if (/^(change|dev|test|demo|secret)/i.test(value)) return true;
  return false;
}

export function assertJwtSecret(): void {
  const secret = process.env.JWT_SECRET || "";
  if (process.env.NODE_ENV === "production" && isWeakSecret(secret)) {
    throw new Error(
      "[security] JWT_SECRET is missing or too weak. Set a 32+ char random value (USB: ~/.flonkstack/keys/jwt.secret)."
    );
  }
  if (process.env.NODE_ENV !== "production" && isWeakSecret(secret)) {
    console.warn("[security] Using weak JWT_SECRET — OK for dev only.");
  }
}

export function assertCronSecret(): void {
  const secret = process.env.CRON_SECRET || "";
  if (process.env.NODE_ENV === "production" && isWeakSecret(secret)) {
    console.warn("[security] CRON_SECRET not set — internal cron worker should use a shared secret.");
  }
}
