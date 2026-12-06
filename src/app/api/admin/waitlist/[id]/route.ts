import { audit, requireAdminApi } from "@/lib/admin";
import { fail, ok, readJson, sameOrigin, zodMessage } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { adminMemberPatchSchema } from "@/lib/validation";
import { ServiceError, saveProfile } from "@/lib/waitlist";

export const runtime = "nodejs";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return fail("Bad request.", 403);
  const [admin, denied] = await requireAdminApi();
  if (denied) return denied;
  const { id } = await ctx.params;
  const parsed = adminMemberPatchSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const { audience, ...profile } = parsed.data;
  try {
    const member = await saveProfile(id, profile, { adminAudience: audience });
    await audit(admin!.user.id, "member.update", "WaitlistMember", id, { fields: Object.keys(parsed.data) });
    return ok({ member });
  } catch (e) {
    if (e instanceof ServiceError) return fail(e.message, e.status);
    throw e;
  }
}

// Deletion on valid request. The audit entry records the id only: no unnecessary PII retained.
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!sameOrigin(req)) return fail("Bad request.", 403);
  const [admin, denied] = await requireAdminApi();
  if (denied) return denied;
  const { id } = await ctx.params;
  const deleted = await prisma.waitlistMember.deleteMany({ where: { id } });
  if (!deleted.count) return fail("Member not found.", 404);
  await audit(admin!.user.id, "member.delete", "WaitlistMember", id);
  return ok();
}
