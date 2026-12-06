import Link from "next/link";
import { COUNTRIES, GENRES } from "@/lib/constants";
import { listMembers, type MemberFilters } from "@/lib/admin-members";

const FILTER_KEYS = ["q", "audience", "country", "ready", "consent", "award", "genre", "profile"] as const;

export default async function Members({ searchParams }: { searchParams: Promise<MemberFilters> }) {
  const sp = await searchParams;
  const { total, rows, page, pages } = await listMembers(sp);
  const active = FILTER_KEYS.filter((k) => sp[k]);
  const qs = (p: number) => new URLSearchParams({ ...Object.fromEntries(active.map((k) => [k, sp[k]!])), page: String(p) }).toString();
  const Sel = ({ name, label, options }: { name: (typeof FILTER_KEYS)[number]; label: string; options: [string, string][] }) => (
    <div><label className="label text-xs" htmlFor={name}>{label}</label>
      <select id={name} name={name} defaultValue={sp[name] ?? ""} className="field !min-h-[40px] !py-1 text-sm"><option value="">Any</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
  );
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3"><h1 className="text-3xl font-bold">Members <span className="text-lg text-muted">({total})</span></h1>
        <form method="POST" action="/api/admin/waitlist/export">
          {active.map((k) => <input key={k} type="hidden" name={k} value={sp[k]} />)}
          <button className="btn btn-ghost !min-h-[40px]">Export CSV ({total})</button>
        </form></div>
      <form className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4" method="GET">
        <div className="sm:col-span-2"><label className="label text-xs" htmlFor="q">Search name, pen name or email</label><input id="q" name="q" defaultValue={sp.q ?? ""} className="field !min-h-[40px] !py-1 text-sm" /></div>
        <Sel name="audience" label="Audience" options={[["READER", "Reader"], ["WRITER", "Writer"], ["BOTH", "Both"]]} />
        <Sel name="country" label="Country" options={COUNTRIES.map((c) => [c.code, c.name])} />
        <Sel name="genre" label="Genre" options={GENRES.map((g) => [g.slug, g.label])} />
        <Sel name="ready" label="Story ready" options={[["yes", "Yes"]]} />
        <Sel name="consent" label="Marketing opt-in" options={[["yes", "Opted in"], ["no", "Not opted in / unsubscribed"]]} />
        <Sel name="award" label="Founding awards" options={[["any", "Has any"], ["none", "None"]]} />
        <Sel name="profile" label="Profile" options={[["yes", "Complete"], ["no", "Incomplete"]]} />
        <div className="flex items-end gap-2"><button className="btn btn-primary !min-h-[40px] text-sm">Filter</button><Link href="/admin/members" className="btn btn-ghost !min-h-[40px] text-sm">Reset</Link></div>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line bg-cream/60 text-xs uppercase text-muted"><tr>{["Email", "Name", "Audience", "Country", "Referrals", "Flags", "Joined"].map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id} className="border-b border-line last:border-0 hover:bg-cream/40">
                <td className="px-4 py-3"><Link className="font-semibold underline" href={`/admin/members/${m.id}`}>{m.email}</Link></td>
                <td className="px-4 py-3">{m.firstName ?? "–"}</td><td className="px-4 py-3">{m.audience}</td><td className="px-4 py-3">{m.countryName ?? "–"}</td>
                <td className="px-4 py-3">{m._count.referralsSent}</td>
                <td className="px-4 py-3 text-xs">{m.writerProfile?.hasStoryReady && <b className="mr-1 text-leaf">READY</b>}{m.foundingAwards.length > 0 && <b className="mr-1 text-orange">FOUNDING</b>}{m.marketingConsent && !m.unsubscribedAt && <span className="mr-1">opt-in</span>}</td>
                <td className="px-4 py-3 text-muted">{m.createdAt.toLocaleDateString("en-GB")}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={7} className="px-4 py-8 text-center text-muted">No members match.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between text-sm">
        {page > 1 ? <Link className="underline" href={`/admin/members?${qs(page - 1)}`}>← Previous</Link> : <span />}
        <span className="text-muted">Page {page} of {pages}</span>
        {page < pages ? <Link className="underline" href={`/admin/members?${qs(page + 1)}`}>Next →</Link> : <span />}
      </div>
    </div>
  );
}
