import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getMemberState } from "@/lib/waitlist";
import { ProfileForm } from "@/components/ProfileForm";
import { AwardControls, DeleteMember } from "@/components/AdminClient";

export default async function MemberDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [m, state] = await Promise.all([
    prisma.waitlistMember.findUnique({ where: { id }, include: { referralReceived: { include: { referrer: { select: { id: true, email: true } } } }, referralsSent: { include: { referred: { select: { id: true, email: true } } }, orderBy: { qualifiedAt: "desc" } }, foundingAwards: true } }),
    getMemberState(id),
  ]);
  if (!m || !state) notFound();
  const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex justify-between gap-4 border-b border-line py-2 text-sm last:border-0"><dt className="text-muted">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>;
  return (
    <div className="space-y-6">
      <Link href="/admin/members" className="text-sm underline">← Members</Link>
      <h1 className="text-3xl font-bold">{m.email}</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <section className="card p-5"><h2 className="mb-2 text-xl font-bold">Details</h2>
            <dl>
              <Row k="Verified" v={m.emailVerifiedAt.toLocaleString("en-GB")} /><Row k="Joined" v={m.createdAt.toLocaleString("en-GB")} />
              <Row k="Marketing" v={m.marketingConsent && !m.unsubscribedAt ? `Opted in ${m.marketingConsentAt?.toLocaleDateString("en-GB") ?? ""} (${m.marketingConsentVersion ?? "n/a"})` : m.unsubscribedAt ? `Unsubscribed ${m.unsubscribedAt.toLocaleDateString("en-GB")}` : "Not opted in"} />
              <Row k="Referral code" v={m.referralCode} /><Row k="Referred by" v={m.referralReceived?.referrer ? <Link className="underline" href={`/admin/members/${m.referralReceived.referrer.id}`}>{m.referralReceived.referrer.email}</Link> : "–"} />
              <Row k="Source" v={[m.signupSource, m.utmSource, m.utmMedium, m.utmCampaign].filter(Boolean).join(" / ") || "–"} />
              <Row k="Profile complete" v={m.profileCompletedAt ? "Yes" : "No"} />
            </dl></section>
          <section className="card p-5"><h2 className="mb-2 text-xl font-bold">Founding recognition</h2>
            <p className="hint mb-3">Verified referrals: {m.referralsSent.length}. Awards from milestones are automatic; manual changes are audited.</p>
            <AwardControls memberId={m.id} held={m.foundingAwards.map((a) => a.kind)} track={m.audience === "BOTH" ? "BOTH" : m.audience} /></section>
          <section className="card p-5"><h2 className="mb-2 text-xl font-bold">Referrals sent</h2>
            <ul className="space-y-1 text-sm">{m.referralsSent.map((r) => <li key={r.id}><Link className="underline" href={`/admin/members/${r.referred.id}`}>{r.referred.email}</Link> <span className="text-muted">· {r.qualifiedAt.toLocaleDateString("en-GB")}</span></li>)}{!m.referralsSent.length && <li className="text-muted">None yet.</li>}</ul></section>
          <DeleteMember memberId={m.id} />
        </div>
        <section className="card p-5"><h2 className="mb-4 text-xl font-bold">Edit profile</h2>
          <ProfileForm key={m.updatedAt.toISOString()} admin endpoint={`/api/admin/waitlist/${m.id}`} member={state} /></section>
      </div>
    </div>
  );
}
