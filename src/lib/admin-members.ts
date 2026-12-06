import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export type MemberFilters = {
  q?: string; audience?: string; country?: string; ready?: string; consent?: string;
  award?: string; genre?: string; profile?: string; page?: string;
};
export const PAGE_SIZE = 25;

export function buildMemberWhere(f: MemberFilters): Prisma.WaitlistMemberWhereInput {
  const and: Prisma.WaitlistMemberWhereInput[] = [];
  if (f.q?.trim()) {
    const q = f.q.trim();
    and.push({ OR: [{ email: { contains: q, mode: "insensitive" } }, { firstName: { contains: q, mode: "insensitive" } }, { writerProfile: { penName: { contains: q, mode: "insensitive" } } }] });
  }
  if (f.audience && ["READER", "WRITER", "BOTH"].includes(f.audience)) and.push({ audience: f.audience as never });
  if (f.country && /^[A-Z]{2}$/.test(f.country)) and.push({ countryCode: f.country });
  if (f.ready === "yes") and.push({ writerProfile: { hasStoryReady: true } });
  if (f.consent === "yes") and.push({ marketingConsent: true, unsubscribedAt: null });
  if (f.consent === "no") and.push({ OR: [{ marketingConsent: false }, { unsubscribedAt: { not: null } }] });
  if (f.award === "any") and.push({ foundingAwards: { some: {} } });
  else if (f.award === "none") and.push({ foundingAwards: { none: {} } });
  if (f.genre) and.push({ OR: [{ readerProfile: { favoriteGenres: { has: f.genre } } }, { writerProfile: { genresWritten: { has: f.genre } } }] });
  if (f.profile === "yes") and.push({ profileCompletedAt: { not: null } });
  if (f.profile === "no") and.push({ profileCompletedAt: null });
  return and.length ? { AND: and } : {};
}

export async function listMembers(f: MemberFilters) {
  const where = buildMemberWhere(f);
  const page = Math.max(1, Number(f.page) || 1);
  const [total, rows] = await Promise.all([
    prisma.waitlistMember.count({ where }),
    prisma.waitlistMember.findMany({
      where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      include: { readerProfile: true, writerProfile: true, foundingAwards: true, _count: { select: { referralsSent: true } } },
    }),
  ]);
  return { total, rows, page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

/** Neutralise spreadsheet formula injection in exported CSV. */
export const csvCell = (v: unknown) => {
  let s = v == null ? "" : Array.isArray(v) ? v.join("; ") : v instanceof Date ? v.toISOString() : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
};

export async function membersToCsv(f: MemberFilters) {
  const rows = await prisma.waitlistMember.findMany({
    where: buildMemberWhere(f), orderBy: { createdAt: "desc" },
    include: { readerProfile: true, writerProfile: true, foundingAwards: true, _count: { select: { referralsSent: true } } },
  });
  const head = ["email", "first_name", "audience", "country", "joined_at", "marketing_opt_in", "unsubscribed_at", "referral_code",
    "verified_referrals", "awards", "reader_genres", "reading_frequency", "reads_web_novels", "pen_name", "writing_experience",
    "writer_genres", "completed_stories", "story_ready", "profile_completed", "utm_source", "utm_medium", "utm_campaign"];
  const lines = rows.map((m) => [
    m.email, m.firstName, m.audience, m.countryName, m.createdAt, m.marketingConsent && !m.unsubscribedAt, m.unsubscribedAt, m.referralCode,
    m._count.referralsSent, m.foundingAwards.map((a) => a.kind), m.readerProfile?.favoriteGenres, m.readerProfile?.readingFrequency,
    m.readerProfile?.currentlyReadsWebNovels, m.writerProfile?.penName, m.writerProfile?.writingExperience, m.writerProfile?.genresWritten,
    m.writerProfile?.completedStories, m.writerProfile?.hasStoryReady, !!m.profileCompletedAt, m.utmSource, m.utmMedium, m.utmCampaign,
  ].map(csvCell).join(","));
  return { csv: [head.join(","), ...lines].join("\r\n"), count: rows.length };
}
