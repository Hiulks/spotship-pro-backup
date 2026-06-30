import { prisma } from "./db";

export async function assertContactInOrg(contactId: string, organizationId: string) {
  const contact = await prisma.contact.findFirst({ where: { id: contactId, organizationId } });
  if (!contact) return null;
  return contact;
}

export async function assertStageInOrg(stageId: string, organizationId: string) {
  const stage = await prisma.pipelineStage.findFirst({
    where: { id: stageId, pipeline: { organizationId } },
  });
  if (!stage) return null;
  return stage;
}

export async function assertOpportunityInOrg(id: string, organizationId: string) {
  return prisma.opportunity.findFirst({
    where: { id, contact: { organizationId } },
    include: { contact: true, stage: { include: { pipeline: true } } },
  });
}

export async function assertCronJobInOrg(jobId: string, organizationId: string) {
  return prisma.cronJob.findFirst({ where: { id: jobId, organizationId } });
}

export async function assertCalendarInOrg(calendarId: string, organizationId: string) {
  return prisma.calendar.findFirst({ where: { id: calendarId, organizationId } });
}

export async function assertFlowInOrg(flowId: string, organizationId: string) {
  return prisma.conversationFlow.findFirst({
    where: { id: flowId, agent: { organizationId } },
    include: { agent: true },
  });
}

export async function assertApiKeyInOrg(keyId: string, organizationId: string) {
  return prisma.apiKey.findFirst({ where: { id: keyId, organizationId } });
}
