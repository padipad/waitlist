import { fail, ok, readJson, sameOrigin, zodMessage } from "@/lib/http";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { createMemberSession } from "@/lib/member-session";
import { accessSchema } from "@/lib/validation";
import { ServiceError, consumeAccessToken } from "@/lib/waitlist";

export const runtime = "nodejs";

// Exchanges an emailed one-time link token for a short-lived HttpOnly session cookie.
// The email link opens a page (/access) that POSTs here, so link scanners can't burn the token.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request.", 403);
  const parsed = accessSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error));
  if (!(await rateLimit(`access:ip:${clientIp(req)}`, 20, 3600))) return fail("Too many attempts.", 429);
  try {
    const memberId = await consumeAccessToken(parsed.data.token);
    await createMemberSession(memberId);
    return ok({ ok: true });
  } catch (e) {
    if (e instanceof ServiceError) return fail(e.message, e.status);
    console.error("access error", e);
    return fail("Something went wrong.", 500);
  }
}
