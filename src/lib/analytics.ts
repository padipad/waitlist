import { prisma } from "@/lib/prisma";
import type { AnalyticsEventType } from "@/generated/prisma/enums";
import { hashForKey } from "@/lib/crypto";

/** Privacy-conscious first-party event. Never stores email or raw IP. Never throws. */
export async function track(
  eventType: AnalyticsEventType,
  o: { memberId?: string | null; visitorKey?: string | null; path?: string | null; source?: string | null } = {},
) {
  try {
    await prisma.waitlistAnalyticsEvent.create({
      data: {
        eventType,
        memberId: o.memberId ?? null,
        anonymousVisitorKey: o.visitorKey ? hashForKey(o.visitorKey) : null,
        path: o.path?.slice(0, 200) ?? null,
        source: o.source?.slice(0, 64) ?? null,
      },
    });
  } catch (e) {
    console.error("analytics error", (e as Error).message);
  }
}
