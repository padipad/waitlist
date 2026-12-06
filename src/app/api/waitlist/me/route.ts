import { fail, ok } from "@/lib/http";
import { getMemberSession } from "@/lib/member-session";
import { getMemberState } from "@/lib/waitlist";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Returns ONLY the signed-in member's own state.
export async function GET() {
  const s = await getMemberSession();
  if (!s) return fail("Not signed in.", 401);
  const member = await getMemberState(s.memberId);
  return member ? ok({ member }) : fail("Not signed in.", 401);
}
