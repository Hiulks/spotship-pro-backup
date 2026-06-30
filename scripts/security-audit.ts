#!/usr/bin/env tsx
/**
 * Flonkstack Security Audit
 * Scans .env, keys dir, gitignore, and common misconfigurations.
 * Run: npm run security:audit
 */
import fs from "fs";
import path from "path";
import { isWeakSecret } from "../src/lib/security";
import { keysDirStatus, loadSecretFile } from "../src/lib/keys";

const ROOT = process.cwd();
interface Finding { level: "error" | "warn" | "info"; msg: string }
const findings: Finding[] = [];

function add(level: Finding["level"], msg: string) {
  findings.push({ level, msg });
}

function loadEnvFile(file: string): Record<string, string> {
  const out: Record<string, string> = {};
  const p = path.join(ROOT, file);
  if (!fs.existsSync(p)) return out;
  for (const line of fs.readFileSync(p, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq < 1) continue;
    const key = t.slice(0, eq);
    let val = t.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    out[key] = val;
  }
  return out;
}

function auditEnv() {
  console.log("\n[1] Environment & secrets");
  const env = loadEnvFile(".env");
  const example = loadEnvFile(".env.example");

  if (!fs.existsSync(path.join(ROOT, ".env"))) {
    add("warn", ".env missing — copy from .env.example");
  }

  if (fs.existsSync(path.join(ROOT, ".env"))) {
  const gitignore = fs.readFileSync(path.join(ROOT, ".gitignore"), "utf8");
  if (!gitignore.includes(".env")) add("error", ".env not in .gitignore");
  }

  const jwt =
    (env.KEYS_FROM_USB !== "false" ? loadSecretFile("jwt.secret") : null) ||
    env.JWT_SECRET ||
    process.env.JWT_SECRET;
  if (isWeakSecret(jwt)) add("error", "JWT_SECRET is missing or weak (<32 chars / placeholder)");
  else add("info", "JWT_SECRET length OK");

  const cron =
    (env.KEYS_FROM_USB !== "false" ? loadSecretFile("cron.secret") : null) ||
    env.CRON_SECRET;
  if (isWeakSecret(cron)) add("warn", "CRON_SECRET not set — set for production cron worker");
  if (env.STRIPE_SECRET_KEY && env.STRIPE_SECRET_KEY.startsWith("sk_live") && isWeakSecret(env.STRIPE_WEBHOOK_SECRET)) {
    add("error", "Live Stripe key set but STRIPE_WEBHOOK_SECRET missing/weak");
  }

  for (const key of Object.keys(env)) {
    if (/secret|password|token|key/i.test(key) && env[key] && env[key].length < 16 && !["SMTP_PORT"].includes(key)) {
      if (env[key] && !["", "false", "true"].includes(env[key])) {
        add("warn", `${key} looks short (${env[key].length} chars)`);
      }
    }
  }

  for (const k of Object.keys(example)) {
    if (!(k in env) && !k.startsWith("#")) add("info", `.env missing optional key: ${k}`);
  }
}

function auditKeysDir() {
  console.log("\n[2] USB / keys directory");
  const status = keysDirStatus();
  add("info", `Keys dir: ${status.dir} (mounted=${status.mounted})`);
  if (!status.mounted) add("warn", "Keys directory does not exist — run: bash scripts/usb-keys-init.sh");
  const required = ["jwt.secret"];
  for (const f of required) {
    if (status.files.includes(f)) add("info", `Found ${f}`);
    else add("warn", `Missing ${f} in keys dir`);
  }
}

function auditCodePatterns() {
  console.log("\n[3] Code pattern scan");
  const patterns = [
    { re: /dev-secret/g, label: "hardcoded dev-secret" },
    { re: /demo1234/g, label: "demo password in source" },
    { re: /sk_live_[a-zA-Z0-9]+/g, label: "live Stripe key in source" },
  ];
  const scanDirs = ["src", "scripts", "prisma"];
  for (const dir of scanDirs) {
    const full = path.join(ROOT, dir);
    if (!fs.existsSync(full)) continue;
    walk(full, (file) => {
      if (!/\.(ts|tsx|js|json|env)$/.test(file)) return;
      if (file.includes("node_modules") || file.includes("security-audit")) return;
      const content = fs.readFileSync(file, "utf8");
      for (const p of patterns) {
        if (p.re.test(content) && !file.endsWith("seed.ts") && !file.endsWith("dry-run.ts")) {
          add("warn", `${p.label} in ${path.relative(ROOT, file)}`);
        }
        p.re.lastIndex = 0;
      }
    });
  }
}

function walk(dir: string, fn: (f: string) => void) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory() && ent.name !== "node_modules" && ent.name !== ".next") walk(p, fn);
    else if (ent.isFile()) fn(p);
  }
}

function auditPermissions() {
  console.log("\n[4] File permissions");
  for (const f of [".env", path.join(process.env.HOME || "", ".flonkstack/keys/jwt.secret")]) {
    if (!fs.existsSync(f)) continue;
    const mode = fs.statSync(f).mode & 0o777;
    if (mode & 0o077) add("warn", `${f} is world/group readable (mode ${mode.toString(8)})`);
    else add("info", `${f} permissions OK`);
  }
}

async function auditLive(base: string) {
  console.log("\n[5] Live endpoint checks");
  try {
    const ai = await fetch(`${base}/api/ai/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ flowId: "x", message: "test" }),
    });
    if (ai.status !== 401) add("error", `/api/ai/chat returned ${ai.status} without auth (expected 401)`);
    else add("info", "/api/ai/chat requires authentication");

    const v1 = await fetch(`${base}/api/v1/contacts`);
    if (v1.status !== 401) add("error", `/api/v1/contacts returned ${v1.status} without auth`);
    else add("info", "/api/v1 requires authentication");
  } catch {
    add("info", "Server not running — skip live checks (start with npm run serve)");
  }
}

async function main() {
  console.log("=== Flonkstack Security Audit ===");
  auditEnv();
  auditKeysDir();
  auditCodePatterns();
  auditPermissions();
  await auditLive(process.env.BASE_URL || "http://127.0.0.1:3000");

  const errors = findings.filter((f) => f.level === "error");
  const warns = findings.filter((f) => f.level === "warn");

  console.log("\n=== Findings ===");
  for (const f of findings) {
    const icon = f.level === "error" ? "✗" : f.level === "warn" ? "!" : "·";
    console.log(`  ${icon} [${f.level}] ${f.msg}`);
  }

  console.log(`\n${errors.length} errors, ${warns.length} warnings, ${findings.length} total`);
  if (errors.length) process.exit(1);
  console.log("\nAudit passed (review warnings before production).\n");
}

main();
