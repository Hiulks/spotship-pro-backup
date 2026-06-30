import { NextRequest } from "next/server";
import { withAuth, jsonOk, jsonError } from "@/lib/api";
import { runCronJob, runAllCronJobsForOrg } from "@/lib/cron";
import { assertCronJobInOrg } from "@/lib/org-scope";
import { prisma } from "@/lib/db";

export async function GET() {
  return withAuth(async (session) => {
    const jobs = await prisma.cronJob.findMany({
      where: { organizationId: session.organizationId },
      include: { runs: { orderBy: { startedAt: "desc" }, take: 5 } },
    });
    return jsonOk(jobs);
  });
}

export async function POST(req: NextRequest) {
  return withAuth(async (session) => {
    const body = await req.json();

    if (body.action === "run_all") {
      const results = await runAllCronJobsForOrg(session.organizationId);
      return jsonOk(results);
    }

    if (body.action === "run" && body.jobId) {
      const job = await assertCronJobInOrg(body.jobId, session.organizationId);
      if (!job) return jsonError("Cron job not found", 404);
      const result = await runCronJob(body.jobId);
      return jsonOk(result);
    }

    const job = await prisma.cronJob.create({
      data: {
        organizationId: session.organizationId,
        name: body.name,
        schedule: body.schedule || "every_5_minutes",
        action: body.action || "backup",
        config: JSON.stringify(body.config || {}),
        status: "active",
      },
    });
    return jsonOk(job);
  });
}
