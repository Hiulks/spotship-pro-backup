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

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("spotship_session")?.value;
  if (!token) return null;
  return verifyToken(token);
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
