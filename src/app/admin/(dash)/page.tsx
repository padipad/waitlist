import { prisma } from "@/lib/prisma";
import { genreLabel } from "@/lib/constants";

const Stat = ({ label, value, hint }: { label: string; value: number | string; hint?: string }) => (
  <div className="card p-5"><p className="text-sm font-semibold text-muted">{label}</p><p className="mt-1 font-serif text-4xl font-bold">{value}</p>{hint && <p className="hint mt-1">{hint}</p>}</div>
);

export default async function Overview() {
  const since30 = new Date(Date.now() - 30 * 864e5);
  const [total, byAudience, ready, consent, unsub, referrals, completed, daily, countries, genres, events, awards] = await Promise.all([
    prisma.waitlistMember.count(),
    prisma.waitlistMember.groupBy({ by: ["audience"], _count: true }),
    prisma.writerProfile.count({ where: { hasStoryReady: true } }),
    prisma.waitlistMember.count({ where: { marketingConsent: true, unsubscribedAt: null } }),
    prisma.waitlistMember.count({ where: { unsubscribedAt: { not: null } } }),
    prisma.referral.count(),
    prisma.waitlistMember.count({ where: { profileCompletedAt: { not: null } } }),
    prisma.$queryRaw<{ d: Date; n: number }[]>`SELECT date_trunc('day', "createdAt") AS d, count(*)::int AS n FROM waitlist_member WHERE "createdAt" > now() - interval '14 days' GROUP BY 1 ORDER BY 1`,
    prisma.waitlistMember.groupBy({ by: ["countryName"], _count: true, where: { countryName: { not: null } }, orderBy: { _count: { countryName: "desc" } }, take: 8 }),
    prisma.$queryRaw<{ g: string; n: number }[]>`SELECT g, count(*)::int AS n FROM (SELECT unnest("favoriteGenres") AS g FROM reader_profile UNION ALL SELECT unnest("genresWritten") FROM writer_profile) t GROUP BY g ORDER BY n DESC LIMIT 8`,
    prisma.waitlistAnalyticsEvent.groupBy({ by: ["eventType"], _count: true, where: { createdAt: { gte: since30 } } }),
    prisma.foundingAward.count(),
  ]);
  const aud = (k: string) => byAudience.find((a) => a.audience === k)?._count ?? 0;
  const ev = (k: string) => events.find((e) => e.eventType === k)?._count ?? 0;
  const max = Math.max(1, ...daily.map((d) => d.n));
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "–");

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold">Overview</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Verified registrations" value={total} />
        <Stat label="Readers / Writers / Both" value={`${aud("READER")} / ${aud("WRITER")} / ${aud("BOTH")}`} />
        <Stat label="Writers with a story ready" value={ready} />
        <Stat label="Verified referrals" value={referrals} hint={`${awards} founding awards`} />
        <Stat label="Profiles completed" value={completed} hint={pct(completed, total)} />
        <Stat label="Marketing opt-in" value={consent} hint={pct(consent, total)} />
        <Stat label="Unsubscribed" value={unsub} />
      </div>

      <section className="card p-5">
        <h2 className="text-xl font-bold">Sign-ups, last 14 days</h2>
        {daily.length === 0 ? <p className="mt-2 text-muted">No sign-ups yet.</p> : (
          <ol className="mt-4 flex h-40 items-end gap-1.5" aria-label="Daily sign-ups">
            {daily.map((d) => (
              <li key={String(d.d)} className="flex h-full flex-1 flex-col justify-end text-center" title={`${new Date(d.d).toDateString()}: ${d.n}`}>
                <span className="text-xs font-semibold">{d.n}</span>
                <span className="block rounded-t bg-gold" style={{ height: `${(d.n / max) * 100}%`, minHeight: 4 }} />
                <span className="mt-1 text-[10px] text-muted">{new Date(d.d).getUTCDate()}</span>
              </li>
            ))}
          </ol>
        )}
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        <section className="card p-5"><h2 className="text-lg font-bold">Top countries</h2>
          <ul className="mt-3 space-y-1 text-sm">{countries.map((c) => <li key={c.countryName} className="flex justify-between"><span>{c.countryName}</span><b>{c._count}</b></li>)}{!countries.length && <li className="text-muted">No profile data yet.</li>}</ul></section>
        <section className="card p-5"><h2 className="text-lg font-bold">Top genres</h2>
          <ul className="mt-3 space-y-1 text-sm">{genres.map((g) => <li key={g.g} className="flex justify-between"><span>{genreLabel(g.g)}</span><b>{g.n}</b></li>)}{!genres.length && <li className="text-muted">No profile data yet.</li>}</ul></section>
        <section className="card p-5"><h2 className="text-lg font-bold">Funnel, last 30 days</h2>
          <ul className="mt-3 space-y-1 text-sm">
            {[["Landing page views", "LANDING_PAGE_VIEW"], ["Form started", "WAITLIST_FORM_STARTED"], ["Codes requested", "OTP_REQUESTED"], ["Emails verified", "EMAIL_VERIFIED"], ["Profiles completed", "PROFILE_COMPLETED"], ["Referral visits", "REFERRAL_LINK_VISITED"], ["Referrals qualified", "REFERRAL_QUALIFIED"]].map(([l, k]) => <li key={k} className="flex justify-between"><span>{l}</span><b>{ev(k)}</b></li>)}
          </ul>
          <p className="hint mt-3">Landing → verified: {pct(ev("EMAIL_VERIFIED"), ev("LANDING_PAGE_VIEW"))}. Event counts, not unique people.</p></section>
      </div>
    </div>
  );
}
