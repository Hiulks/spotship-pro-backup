import { withApiKeyManager, jsonOk, jsonError } from "@/lib/api";
import { createApiKey } from "@/lib/api-keys";
import { assertApiKeyInOrg } from "@/lib/org-scope";
import { prisma } from "@/lib/db";
import { NextRequest } from "next/server";

export async function GET() {
  return withApiKeyManager(async (session) => {
    const keys = await prisma.apiKey.findMany({
      where: { organizationId: session.organizationId },
      select: { id: true, name: true, prefix: true, lastUsedAt: true, createdAt: true },
    });
    return jsonOk(keys);
  });
}

export async function POST(req: NextRequest) {
  return withApiKeyManager(async (session) => {
    const { name } = await req.json();
    const result = await createApiKey(session.organizationId, name || "API Key");
    return jsonOk({ ...result, warning: "Save this key now — it won't be shown again" });
  });
}

export async function DELETE(req: NextRequest) {
  return withApiKeyManager(async (session) => {
    const { id } = await req.json();
    if (!id) return jsonError("id required");

    const key = await assertApiKeyInOrg(id, session.organizationId);
    if (!key) return jsonError("API key not found", 404);

    await prisma.apiKey.delete({ where: { id } });
    return jsonOk({ revoked: true, id });
  });
}
