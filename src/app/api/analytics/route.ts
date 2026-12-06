import { track } from "@/lib/analytics";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { fail, ok, readJson } from "@/lib/http";
import { analyticsSchema } from "@/lib/validation";

export const runtime = "nodejs";

// Only a fixed allow-list of top-of-funnel events can be reported by the browser.
export async function POST(req: Request) {
  const parsed = analyticsSchema.safeParse(await readJson(req));
  if (!parsed.success) return fail("Invalid event.");
  if (!(await rateLimit(`an:ip:${clientIp(req)}`, 120, 3600))) return ok();
  await track(parsed.data.event, { visitorKey: parsed.data.visitorKey, path: parsed.data.path, source: parsed.data.source });
  return ok();
}
