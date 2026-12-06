import { ok } from "@/lib/http";
import { requireAdminApi } from "@/lib/admin";
import { listMembers } from "@/lib/admin-members";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const [, denied] = await requireAdminApi();
  if (denied) return denied;
  const sp = Object.fromEntries(new URL(req.url).searchParams);
  const { total, rows, page, pages } = await listMembers(sp);
  return ok({
    total, page, pages,
    members: rows.map((m) => ({ id: m.id, email: m.email, firstName: m.firstName, audience: m.audience, country: m.countryName, createdAt: m.createdAt,
      referrals: m._count.referralsSent, awards: m.foundingAwards.map((a) => a.kind), storyReady: m.writerProfile?.hasStoryReady ?? null })),
  });
}
