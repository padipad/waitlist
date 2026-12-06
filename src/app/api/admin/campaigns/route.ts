import { audit, requireAdminApi } from "@/lib/admin";
import { sendCampaign } from "@/lib/brevo";
import { fail, ok, readJson, sameOrigin, zodMessage } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { campaignSchema } from "@/lib/validation";
import type { Prisma } from "@/generated/prisma/client";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request.", 403);
  const [admin, denied] = await requireAdminApi();
  if (denied) return denied;
  const parsed = campaignSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const c = parsed.data;

  // The consent filter is hard-coded server-side: it cannot be switched off from the UI or API.
  const and: Prisma.WaitlistMemberWhereInput[] = [{ marketingConsent: true }, { unsubscribedAt: null }];
  if (c.audience !== "ALL") and.push(c.audience === "BOTH" ? { audience: "BOTH" } : { audience: { in: [c.audience, "BOTH"] } });
  if (c.country) and.push({ countryCode: c.country });
  if (c.writersWithStoryReady) and.push({ writerProfile: { hasStoryReady: true } });
  if (c.foundingOnly) and.push({ foundingAwards: { some: {} } });
  const where = { AND: and };

  const count = await prisma.waitlistMember.count({ where });
  if (!c.send) return ok({ count });
  if (count === 0) return fail("No opted-in members match this audience.");

  const members = await prisma.waitlistMember.findMany({ where, select: { email: true, firstName: true } });
  const campaign = await prisma.emailCampaign.create({
    data: { name: c.name, subject: c.subject, status: "SENDING", audienceFilter: { ...c, send: undefined, recipientCount: count } as never, createdByAdminId: admin!.user.id },
  });
  try {
    const providerCampaignId = await sendCampaign({ name: c.name, subject: c.subject, body: c.body, members });
    await prisma.emailCampaign.update({ where: { id: campaign.id }, data: { status: "SENT", sentAt: new Date(), providerCampaignId } });
    await audit(admin!.user.id, "campaign.send", "EmailCampaign", campaign.id, { recipients: count });
    return ok({ count, status: "SENT" });
  } catch (e) {
    console.error("campaign error", (e as Error).message);
    await prisma.emailCampaign.update({ where: { id: campaign.id }, data: { status: "FAILED" } });
    return fail("The campaign couldn't be sent. Check the Brevo configuration and try again.", 502);
  }
}
