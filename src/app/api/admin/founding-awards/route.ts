import { audit, requireAdminApi } from "@/lib/admin";
import { AWARD_TRACK } from "@/lib/constants";
import { fail, ok, readJson, sameOrigin, zodMessage } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { awardAssignSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request.", 403);
  const [admin, denied] = await requireAdminApi();
  if (denied) return denied;
  const parsed = awardAssignSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const { memberId, kind, action } = parsed.data;
  const track = AWARD_TRACK[kind];
  if (!(await prisma.waitlistMember.findUnique({ where: { id: memberId }, select: { id: true } }))) return fail("Member not found.", 404);

  if (action === "assign") {
    await prisma.foundingAward.upsert({
      where: { memberId_track_kind: { memberId, track, kind } },
      create: { memberId, track, kind, source: "MANUAL_ADMIN_ASSIGNMENT", awardedByAdminId: admin!.user.id },
      update: {},
    });
  } else {
    await prisma.foundingAward.deleteMany({ where: { memberId, track, kind } });
  }
  await audit(admin!.user.id, `award.${action}`, "FoundingAward", memberId, { kind });
  return ok();
}
