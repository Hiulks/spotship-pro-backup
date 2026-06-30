import { NextRequest } from "next/server";
import { withAuth, jsonOk, jsonError } from "@/lib/api";
import { processAiMessage } from "@/lib/ai";
import { assertFlowInOrg } from "@/lib/org-scope";

export async function POST(req: NextRequest) {
  return withAuth(async (session) => {
    const { flowId, sessionId, message, contactId } = await req.json();
    if (!flowId || !message) return jsonError("flowId and message required");

    const flow = await assertFlowInOrg(flowId, session.organizationId);
    if (!flow) return jsonError("Flow not found", 404);

    if (contactId) {
      const { assertContactInOrg } = await import("@/lib/org-scope");
      const contact = await assertContactInOrg(contactId, session.organizationId);
      if (!contact) return jsonError("Contact not found", 404);
    }

    const result = await processAiMessage(flowId, sessionId, message, contactId);
    return jsonOk(result);
  });
}
