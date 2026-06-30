import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { signToken, verifyPassword, sessionCookieOptions } from "@/lib/auth";

const DEMO_EMAIL = "demo@flonkstack.io";

export async function POST(req: NextRequest) {
  const { email, password } = await req.json();
  const normalizedEmail =
    email?.toLowerCase() === "demo@spotship.io" ? DEMO_EMAIL : email?.toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: { memberships: { include: { organization: true } } },
  });

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  const membership = user.memberships[0];
  if (!membership) {
    return NextResponse.json({ error: "No organization found" }, { status: 403 });
  }

  const token = signToken({
    id: user.id,
    email: user.email,
    name: user.name,
    organizationId: membership.organizationId,
    organizationSlug: membership.organization.slug,
    role: membership.role,
  });

  const response = NextResponse.json({
    user: { id: user.id, email: user.email, name: user.name },
    organization: membership.organization,
  });

  response.cookies.set("flonkstack_session", token, sessionCookieOptions());

  return response;
}
