import { fail, ok, readJson, sameOrigin } from "@/lib/http";
import { verifyUnsubscribe } from "@/lib/crypto";
import { getMemberSession } from "@/lib/member-session";
import { unsubscribeMember } from "@/lib/waitlist";

export const runtime = "nodejs";

// Disables promotional consent only. The waitlist membership is kept.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request.", 403);
  const body = (await readJson(req)) as { token?: string } | null;
  let memberId: string | null = null;
  if (body?.token) memberId = verifyUnsubscribe(body.token);
  else memberId = (await getMemberSession())?.memberId ?? null;
  if (!memberId) return fail("This unsubscribe link isn't valid.", 400);
  await unsubscribeMember(memberId);
  return ok({ ok: true });
}
