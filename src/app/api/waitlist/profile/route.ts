import { fail, ok, readJson, sameOrigin, zodMessage } from "@/lib/http";
import { getMemberSession } from "@/lib/member-session";
import { profileSchema } from "@/lib/validation";
import { ServiceError, saveProfile } from "@/lib/waitlist";

export const runtime = "nodejs";

export async function PATCH(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request.", 403);
  const s = await getMemberSession();
  if (!s) return fail("Your session has expired. Request a fresh link to continue.", 401);
  const parsed = profileSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail(zodMessage(parsed.error));
  try {
    return ok({ member: await saveProfile(s.memberId, parsed.data) });
  } catch (e) {
    if (e instanceof ServiceError) return fail(e.message, e.status);
    console.error("profile error", e);
    return fail("Couldn't save your profile. Please try again.", 500);
  }
}
