import { ok } from "@/lib/http";
import { clearMemberSession } from "@/lib/member-session";

export const runtime = "nodejs";

export async function DELETE() {
  await clearMemberSession();
  return ok();
}
