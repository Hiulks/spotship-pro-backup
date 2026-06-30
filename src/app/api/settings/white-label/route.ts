import { NextRequest } from "next/server";
import { withAuth, withWhiteLabelManager, jsonOk } from "@/lib/api";
import { prisma } from "@/lib/db";
import { pickFields } from "@/lib/api-v1";

const WHITE_LABEL_FIELDS = [
  "brandName",
  "logoUrl",
  "primaryColor",
  "customDomain",
  "supportEmail",
  "hidePoweredBy",
] as const;

const SAAS_FIELDS = [
  "enabled",
  "resellerName",
  "defaultPlan",
  "stripeConnectId",
  "allowSubAccounts",
  "maxSubAccounts",
  "revenueSharePercent",
] as const;

export async function GET() {
  return withAuth(async (session) => {
    const config = await prisma.whiteLabelConfig.findUnique({
      where: { organizationId: session.organizationId },
    });
    const saas = await prisma.saasConfig.findUnique({
      where: { organizationId: session.organizationId },
    });
    return jsonOk({ whiteLabel: config, saas });
  });
}

export async function PUT(req: NextRequest) {
  return withWhiteLabelManager(async (session) => {
    const body = await req.json();
    const wlData = pickFields(body, [...WHITE_LABEL_FIELDS]);

    const whiteLabel = await prisma.whiteLabelConfig.upsert({
      where: { organizationId: session.organizationId },
      create: {
        organizationId: session.organizationId,
        brandName: (wlData.brandName as string) || "My Brand",
        ...wlData,
      },
      update: wlData,
    });

    if (body.saas) {
      const saasData = pickFields(body.saas as Record<string, unknown>, [...SAAS_FIELDS]);
      await prisma.saasConfig.upsert({
        where: { organizationId: session.organizationId },
        create: { organizationId: session.organizationId, ...saasData },
        update: saasData,
      });
    }

    return jsonOk(whiteLabel);
  });
}
