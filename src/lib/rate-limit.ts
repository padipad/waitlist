import { prisma } from "@/lib/prisma";
import { hashForKey } from "@/lib/crypto";

/** Atomic fixed-window counter. Returns true when the request is allowed. */
export async function rateLimit(rawKey: string, limit: number, windowSeconds: number) {
  const key = hashForKey(rawKey);
  const rows = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO rate_limit ("key", "count", "windowStart")
    VALUES (${key}, 1, (NOW() AT TIME ZONE 'UTC'))
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN rate_limit."windowStart" < (NOW() AT TIME ZONE 'UTC') - make_interval(secs => ${windowSeconds}::int)
                     THEN 1 ELSE rate_limit."count" + 1 END,
      "windowStart" = CASE WHEN rate_limit."windowStart" < (NOW() AT TIME ZONE 'UTC') - make_interval(secs => ${windowSeconds}::int)
                           THEN (NOW() AT TIME ZONE 'UTC') ELSE rate_limit."windowStart" END
    RETURNING "count"`;
  return (rows[0]?.count ?? 1) <= limit;
}

export function clientIp(req: Request) {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "unknown").trim();
}

/** Opportunistic cleanup so the table stays tiny. */
export async function pruneRateLimits() {
  await prisma.rateLimit.deleteMany({ where: { windowStart: { lt: new Date(Date.now() - 24 * 3600 * 1000) } } });
}
