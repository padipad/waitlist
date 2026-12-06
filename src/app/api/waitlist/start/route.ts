import { clientIp, rateLimit } from "@/lib/rate-limit";
import { fail, ok, readJson, sameOrigin, zodMessage } from "@/lib/http";
import { startSchema } from "@/lib/validation";
import { ServiceError, startRegistration } from "@/lib/waitlist";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request.", 403);
  const parsed = startSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const { email, audience, marketingConsent, attribution } = parsed.data;

  const okIp = await rateLimit(`start:ip:${clientIp(req)}`, 10, 3600);
  const okEmail = await rateLimit(`start:email:${email}`, 8, 3600);
  if (!okIp || !okEmail) return fail("Too many attempts. Please try again later.", 429);

  try {
    const r = await startRegistration({ email, audience, marketingConsent, attribution });
    // Identical response for new, pending and existing emails: no enumeration.
    return ok({ ok: true, ...r });
  } catch (e) {
    if (e instanceof ServiceError) return fail(e.message, e.status);
    console.error("start error", e);
    return fail("Something went wrong. Please try again.", 500);
  }
}
