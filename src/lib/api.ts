import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { canManageApiKeys, canManageWhiteLabel, isOwner } from "@/lib/rbac";

type Session = NonNullable<Awaited<ReturnType<typeof getSession>>>;

export async function withAuth(handler: (session: Session) => Promise<NextResponse>) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return handler(session);
}

export async function withOwner(handler: (session: Session) => Promise<NextResponse>) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isOwner(session)) return NextResponse.json({ error: "Forbidden — owner role required" }, { status: 403 });
  return handler(session);
}

export async function withApiKeyManager(handler: (session: Session) => Promise<NextResponse>) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageApiKeys(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return handler(session);
}

export async function withWhiteLabelManager(handler: (session: Session) => Promise<NextResponse>) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!canManageWhiteLabel(session)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  return handler(session);
}

export function jsonOk<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
