import { NextRequest } from "next/server";
import { jsonOk, jsonError } from "@/lib/api";
import { runDueCronJobs } from "@/lib/cron";
import { isWeakSecret } from "@/lib/security";

function authorizeCron(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET || "";
  if (isWeakSecret(secret)) return false;
  const bearer = req.headers.get("authorization");
  const token =
    (bearer?.startsWith("Bearer ") ? bearer.slice(7) : null) ||
    req.headers.get("x-cron-secret");
  return token === secret;
}

/** External cron trigger (Render Cron, Railway, cron-job.org). */
export async function POST(req: NextRequest) {
  if (isWeakSecret(process.env.CRON_SECRET)) {
    return jsonError("CRON_SECRET not configured", 503);
  }
  if (!authorizeCron(req)) {
    return jsonError("Unauthorized", 401);
  }
  const results = await runDueCronJobs();
  return jsonOk({ ran: results.length, results });
}
