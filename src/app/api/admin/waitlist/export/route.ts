import { audit, requireAdminApi } from "@/lib/admin";
import { membersToCsv, type MemberFilters } from "@/lib/admin-members";
import { fail, sameOrigin } from "@/lib/http";

export const runtime = "nodejs";

// Accepts a plain HTML form POST (filters as fields) so no client JS is needed.
export async function POST(req: Request) {
  if (!sameOrigin(req)) return fail("Bad request.", 403);
  const [admin, denied] = await requireAdminApi();
  if (denied) return denied;
  const form = await req.formData();
  const f: MemberFilters = {};
  for (const k of ["q", "audience", "country", "ready", "consent", "award", "genre", "profile"] as const) {
    const v = form.get(k);
    if (typeof v === "string" && v) f[k] = v;
  }
  const { csv, count } = await membersToCsv(f);
  await audit(admin!.user.id, "member.export", "WaitlistMember", null, { filters: f, count });
  return new Response("\uFEFF" + csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="padipad-waitlist-${new Date().toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store",
    },
  });
}
