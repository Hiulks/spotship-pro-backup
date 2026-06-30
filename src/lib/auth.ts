import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "./db";
import { isWeakSecret } from "./security";

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (secret && !isWeakSecret(secret)) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET not configured");
  }
  return secret || "dev-secret";
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  organizationId: string;
  organizationSlug: string;
  role: string;
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function signToken(payload: SessionUser): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "7d" });
}

export function verifyToken(token: string): SessionUser | null {
  try {
    return jwt.verify(token, getJwtSecret()) as SessionUser;
  } catch {
    return null;
  }
}

export function sessionCookieOptions() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "";
  const secure =
    process.env.COOKIE_SECURE === "true" ||
    (process.env.COOKIE_SECURE !== "false" && appUrl.startsWith("https://"));
  return {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  };
}

async function getDevBypassSession(): Promise<SessionUser | null> {
  if (process.env.NODE_ENV === "production" || process.env.DEV_SKIP_AUTH !== "true") {
    return null;
  }
  const user = await prisma.user.findUnique({
    where: { email: "demo@flonkstack.io" },
    include: { memberships: { include: { organization: true } } },
  });
  const membership = user?.memberships[0];
  if (!user || !membership) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    organizationId: membership.organizationId,
    organizationSlug: membership.organization.slug,
    role: membership.role,
  };
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("flonkstack_session")?.value;
  if (token) {
    const session = verifyToken(token);
    if (session) return session;
  }
  return getDevBypassSession();
}

export async function requireSession(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) throw new Error("Unauthorized");
  return session;
}

export async function getOrganizationContext(orgId: string) {
  return prisma.organization.findUnique({
    where: { id: orgId },
    include: { whiteLabel: true, saasConfig: true },
  });
}
