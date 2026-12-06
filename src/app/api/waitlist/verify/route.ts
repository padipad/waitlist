import { clientIp, rateLimit } from "@/lib/rate-limit";
import { fail, ok, readJson, sameOrigin, zodMessage } from "@/lib/http";
import { createMemberSession } from "@/lib/member-session";
import { verifySchema } from "@/lib/validation";
import { ServiceError, getMemberState, verifyRegistration } from "@/lib/waitlist";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request.", 403);
  const parsed = verifySchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const { email, code } = parsed.data;

  const okIp = await rateLimit(`verify:ip:${clientIp(req)}`, 30, 3600);
  const okEmail = await rateLimit(`verify:email:${email}`, 20, 3600);
  if (!okIp || !okEmail) return fail("Too many attempts. Please try again later.", 429);

  try {
    const r = await verifyRegistration({ email, code });
    await createMemberSession(r.memberId);
    return ok({ ok: true, isNew: r.isNew, member: await getMemberState(r.memberId) });
  } catch (e) {
    if (e instanceof ServiceError) return fail(e.message, e.status, { code: e.code });
    console.error("verify error", e);
    return fail("Something went wrong. Please try again.", 500);
  }
}
