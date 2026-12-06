import { clientIp, rateLimit } from "@/lib/rate-limit";
import { fail, ok, readJson, sameOrigin, zodMessage } from "@/lib/http";
import { profileLinkSchema } from "@/lib/validation";
import { sendProfileLink } from "@/lib/waitlist";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request.", 403);
  const parsed = profileLinkSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error));
  const { email } = parsed.data;
  const allowed = (await rateLimit(`plink:ip:${clientIp(req)}`, 6, 3600)) && (await rateLimit(`plink:email:${email}`, 3, 3600));
  if (!allowed) return fail("Too many requests. Please try again later.", 429);
  try {
    await sendProfileLink(email);
  } catch (e) {
    console.error("profile-link error", e);
  }
  // Same response whether or not the email is registered.
  return ok({ ok: true, message: "If that email is on the waitlist, we've sent a secure link to it." });
}
