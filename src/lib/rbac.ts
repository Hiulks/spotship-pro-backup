import type { SessionUser } from "./auth";

export type MemberRole = "owner" | "member";

export function isOwner(session: SessionUser): boolean {
  return session.role === "owner" || session.role === "api";
}

export function canManageSecrets(session: SessionUser): boolean {
  return isOwner(session);
}

export function canManageApiKeys(session: SessionUser): boolean {
  return isOwner(session);
}

export function canManageWhiteLabel(session: SessionUser): boolean {
  return isOwner(session);
}
