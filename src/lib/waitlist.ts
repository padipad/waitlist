import { prisma } from "@/lib/prisma";
import type { AudienceType, FoundingAwardKind, FoundingTrack } from "@/generated/prisma/enums";
import {
  COMPLETE_PROFILE_LINK_TTL_MS, COUNTRIES, MANAGE_PROFILE_LINK_TTL_MS, MARKETING_CONSENT_VERSION,
  MILESTONES, OTP, SITE,
} from "@/lib/constants";
import { generateOtp, hashOtp, hashToken, newOpaqueToken, newReferralCode, safeEqualHex, signUnsubscribe } from "@/lib/crypto";
import { otpEmail, profileLinkEmail, sendMail, welcomeEmail, writerReadyEmail } from "@/lib/email";
import { track } from "@/lib/analytics";
import type { ProfileInput } from "@/lib/validation";

const isUniqueViolation = (e: unknown) => (e as { code?: string })?.code === "P2002";
export class ServiceError extends Error {
  constructor(public code: string, message: string, public status = 400) {
    super(message);
  }
}

export type Attribution = { ref?: string; source?: string; utmSource?: string; utmMedium?: string; utmCampaign?: string };

// ---------------------------------------------------------------- start

export async function startRegistration(input: { audience: AudienceType; email: string; marketingConsent: boolean; attribution?: Attribution }) {
  const { email, audience, marketingConsent, attribution: a } = input;
  const existing = await prisma.waitlistMember.findUnique({ where: { email }, select: { id: true } });
  const pending = await prisma.waitlistVerification.findUnique({ where: { email } });
  const now = Date.now();

  // Resend cooldown: respond identically without sending again.
  if (pending && now - pending.lastSentAt.getTime() < OTP.resendCooldownMs) {
    return { resendAfterSeconds: Math.ceil((OTP.resendCooldownMs - (now - pending.lastSentAt.getTime())) / 1000) };
  }
  const withinHour = !!pending && now - pending.createdAt.getTime() < 3600_000;
  if (pending && withinHour && pending.resendCount >= OTP.maxSendsPerHour) {
    throw new ServiceError("TOO_MANY_CODES", "Too many codes requested for this email. Please try again in a while.", 429);
  }

  const code = generateOtp();
  const data = {
    purpose: existing ? ("MANAGE_PROFILE" as const) : ("JOIN" as const),
    codeHash: hashOtp(email, code),
    audience,
    // Keep an earlier referral code if this retry doesn't carry one.
    referralCode: a?.ref?.toUpperCase() ?? pending?.referralCode ?? null,
    marketingConsent,
    marketingConsentAt: marketingConsent ? new Date() : null,
    marketingConsentVersion: marketingConsent ? MARKETING_CONSENT_VERSION : null,
    signupSource: a?.source ?? pending?.signupSource ?? null,
    utmSource: a?.utmSource ?? pending?.utmSource ?? null,
    utmMedium: a?.utmMedium ?? pending?.utmMedium ?? null,
    utmCampaign: a?.utmCampaign ?? pending?.utmCampaign ?? null,
    attemptsUsed: 0,
    resendCount: pending && withinHour ? pending.resendCount + 1 : 0,
    lastSentAt: new Date(),
    expiresAt: new Date(now + OTP.ttlMs),
    consumedAt: null,
    ...(pending && !withinHour ? { createdAt: new Date() } : {}),
  };
  // Rotating the single per-email row invalidates the previous code.
  await prisma.waitlistVerification.upsert({ where: { email }, create: { email, ...data }, update: data });

  const mail = otpEmail(code, !!existing);
  const sent = await sendMail({ ...mail, to: email });
  if (!sent) throw new ServiceError("EMAIL_FAILED", "We couldn't send the code right now. Please try again shortly.", 502);

  await track("OTP_REQUESTED", { source: a?.source });
  return { resendAfterSeconds: Math.ceil(OTP.resendCooldownMs / 1000) };
}

// ---------------------------------------------------------------- verify

export async function verifyRegistration(input: { email: string; code: string }) {
  const { email, code } = input;
  const v = await prisma.waitlistVerification.findUnique({ where: { email } });
  const bad = () => new ServiceError("INVALID_CODE", "That code is incorrect or has expired. Check it or request a new one.", 400);
  if (!v || v.consumedAt || v.expiresAt < new Date()) throw bad();
  if (v.attemptsUsed >= OTP.maxAttempts) {
    throw new ServiceError("TOO_MANY_ATTEMPTS", "Too many incorrect attempts. Request a new code.", 429);
  }
  if (!safeEqualHex(v.codeHash, hashOtp(email, code))) {
    await prisma.waitlistVerification.update({ where: { id: v.id }, data: { attemptsUsed: { increment: 1 } } });
    throw bad();
  }

  type Result = { memberId: string; isNew: boolean; referrerId: string | null };
  const result: Result = await prisma.$transaction(async (tx) => {
    // Consuming the row is the single-use lock; a concurrent verify gets count 0.
    const consumed = await tx.waitlistVerification.deleteMany({ where: { id: v.id, codeHash: v.codeHash } });
    if (consumed.count !== 1) throw bad();

    let member = await tx.waitlistMember.findUnique({ where: { email } });
    let isNew = false;
    if (!member) {
      isNew = true;
      member = await tx.waitlistMember.create({
        data: {
          email,
          audience: v.audience,
          referralCode: newReferralCode(),
          emailVerifiedAt: new Date(),
          marketingConsent: v.marketingConsent,
          marketingConsentAt: v.marketingConsent ? v.marketingConsentAt ?? new Date() : null,
          marketingConsentVersion: v.marketingConsent ? v.marketingConsentVersion : null,
          signupSource: v.signupSource,
          utmSource: v.utmSource,
          utmMedium: v.utmMedium,
          utmCampaign: v.utmCampaign,
          ...(v.audience !== "WRITER" ? { readerProfile: { create: {} } } : {}),
          ...(v.audience !== "READER" ? { writerProfile: { create: {} } } : {}),
        },
      });
    } else if (v.marketingConsent && (!member.marketingConsent || member.unsubscribedAt)) {
      // Existing member actively opting in again.
      member = await tx.waitlistMember.update({
        where: { id: member.id },
        data: { marketingConsent: true, marketingConsentAt: new Date(), marketingConsentVersion: MARKETING_CONSENT_VERSION, unsubscribedAt: null },
      });
    }

    // Referral: only a genuinely new, verified member can qualify, exactly once.
    let referrerId: string | null = null;
    if (isNew && v.referralCode) {
      const referrer = await tx.waitlistMember.findUnique({ where: { referralCode: v.referralCode }, select: { id: true, email: true } });
      if (referrer && referrer.id !== member.id && referrer.email !== email) {
        try {
          await tx.referral.create({ data: { referrerId: referrer.id, referredMemberId: member.id, codeUsed: v.referralCode } });
          referrerId = referrer.id;
        } catch (e) {
          if (!isUniqueViolation(e)) throw e;
        }
      }
    }
    return { memberId: member.id, isNew, referrerId };
  });

  if (result.referrerId) {
    await syncMilestoneAwards(result.referrerId);
    await track("REFERRAL_QUALIFIED", { memberId: result.referrerId });
  }
  await track("EMAIL_VERIFIED", { memberId: result.memberId, source: v.signupSource });
  if (result.isNew) await sendWelcome(result.memberId);
  return result;
}

async function sendWelcome(memberId: string) {
  const m = await prisma.waitlistMember.findUnique({ where: { id: memberId } });
  if (!m) return;
  const token = await issueAccessToken(m.id, "COMPLETE_PROFILE", COMPLETE_PROFILE_LINK_TTL_MS);
  const mail = welcomeEmail({
    firstName: m.firstName,
    referralUrl: `${SITE.url}/join?ref=${m.referralCode}`,
    profileUrl: `${SITE.url}/access?token=${token}`,
    social: [{ label: "X", url: SITE.x }, { label: "Instagram", url: SITE.instagram }, { label: "Facebook", url: SITE.facebook }, { label: "TikTok", url: SITE.tiktok }],
  });
  await sendMail({ ...mail, to: m.email });
}

// ---------------------------------------------------------------- awards

/** Idempotent: unique(memberId, track, kind) + skipDuplicates means recounting never duplicates. */
export async function syncMilestoneAwards(referrerId: string) {
  const m = await prisma.waitlistMember.findUnique({ where: { id: referrerId }, select: { audience: true } });
  if (!m) return;
  const count = await prisma.referral.count({ where: { referrerId } });
  const tracks: FoundingTrack[] = m.audience === "BOTH" ? ["READER", "WRITER"] : [m.audience];
  const rows = tracks.flatMap((track) =>
    MILESTONES.filter((ms) => count >= ms.threshold).map((ms) => ({
      memberId: referrerId,
      track,
      kind: (track === "READER" ? ms.reader : ms.writer) as FoundingAwardKind,
      threshold: ms.threshold,
      source: "REFERRAL_MILESTONE" as const,
      referralCountAtAward: count,
    })),
  );
  if (rows.length) await prisma.foundingAward.createMany({ data: rows, skipDuplicates: true });
}

// ---------------------------------------------------------------- member state

export async function getMemberState(memberId: string) {
  const m = await prisma.waitlistMember.findUnique({
    where: { id: memberId },
    include: { readerProfile: true, writerProfile: true, foundingAwards: true },
  });
  if (!m) return null;
  const referralCount = await prisma.referral.count({ where: { referrerId: m.id } });
  return {
    email: m.email,
    audience: m.audience,
    firstName: m.firstName,
    countryCode: m.countryCode,
    referralCode: m.referralCode,
    referralUrl: `${SITE.url}/join?ref=${m.referralCode}`,
    referralCount,
    marketingConsent: m.marketingConsent && !m.unsubscribedAt,
    profileCompleted: !!m.profileCompletedAt,
    reader: m.readerProfile && {
      favoriteGenres: m.readerProfile.favoriteGenres,
      readingFrequency: m.readerProfile.readingFrequency,
      currentlyReadsWebNovels: m.readerProfile.currentlyReadsWebNovels,
      completed: !!m.readerProfile.profileCompletedAt,
    },
    writer: m.writerProfile && {
      penName: m.writerProfile.penName,
      writingExperience: m.writerProfile.writingExperience,
      genresWritten: m.writerProfile.genresWritten,
      completedStories: m.writerProfile.completedStories,
      hasStoryReady: m.writerProfile.hasStoryReady,
      completed: !!m.writerProfile.profileCompletedAt,
    },
    awards: m.foundingAwards.map((a) => ({ kind: a.kind, track: a.track, awardedAt: a.awardedAt })),
  };
}

// ---------------------------------------------------------------- profile

export async function saveProfile(memberId: string, input: ProfileInput, opts: { adminAudience?: AudienceType } = {}) {
  const before = await prisma.waitlistMember.findUnique({
    where: { id: memberId },
    include: { readerProfile: true, writerProfile: true },
  });
  if (!before) throw new ServiceError("NOT_FOUND", "Member not found.", 404);

  let audience: AudienceType = opts.adminAudience ?? before.audience;
  if (!opts.adminAudience && input.upgradeTo === "BOTH") audience = "BOTH"; // upgrade only
  if (input.reader && audience === "WRITER") throw new ServiceError("ROLE", "Add reader interest first.", 400);
  if (input.writer && audience === "READER") throw new ServiceError("ROLE", "Add writer interest first.", 400);

  const country = input.countryCode ? COUNTRIES.find((c) => c.code === input.countryCode) : undefined;

  const after = await prisma.$transaction(async (tx) => {
    if (audience !== "WRITER") await tx.readerProfile.upsert({ where: { memberId }, create: { memberId }, update: {} });
    if (audience !== "READER") await tx.writerProfile.upsert({ where: { memberId }, create: { memberId }, update: {} });
    if (input.reader) await tx.readerProfile.update({ where: { memberId }, data: input.reader });
    if (input.writer) {
      const { penName, ...rest } = input.writer;
      await tx.writerProfile.update({ where: { memberId }, data: { ...rest, ...(penName !== undefined ? { penName: penName || null } : {}) } });
    }
    await tx.waitlistMember.update({
      where: { id: memberId },
      data: {
        audience,
        ...(input.firstName ? { firstName: input.firstName } : {}),
        ...(country ? { countryCode: country.code, countryName: country.name } : {}),
      },
    });

    const m = await tx.waitlistMember.findUniqueOrThrow({ where: { id: memberId }, include: { readerProfile: true, writerProfile: true } });
    const rp = m.readerProfile, wp = m.writerProfile;
    const readerDone = !!rp && rp.favoriteGenres.length > 0 && !!rp.readingFrequency && rp.currentlyReadsWebNovels !== null;
    const writerDone = !!wp && !!wp.writingExperience && wp.genresWritten.length > 0 && !!wp.completedStories && wp.hasStoryReady !== null;
    const now = new Date();
    if (rp) await tx.readerProfile.update({ where: { memberId }, data: { profileCompletedAt: readerDone ? rp.profileCompletedAt ?? now : null } });
    if (wp) await tx.writerProfile.update({ where: { memberId }, data: { profileCompletedAt: writerDone ? wp.profileCompletedAt ?? now : null } });
    const sharedDone = !!m.firstName && !!m.countryCode;
    const allDone = sharedDone && (audience === "WRITER" || readerDone) && (audience === "READER" || writerDone);
    await tx.waitlistMember.update({ where: { id: memberId }, data: { profileCompletedAt: allDone ? m.profileCompletedAt ?? now : null } });
    return { m, allDone, wp };
  });

  // Upgrading audience can unlock the other track's already-earned milestones.
  if (audience !== before.audience) await syncMilestoneAwards(memberId);

  if (after.allDone && !before.profileCompletedAt) await track("PROFILE_COMPLETED", { memberId });

  // Founder notification only the first time "story ready" becomes true.
  if (input.writer?.hasStoryReady === true && before.writerProfile?.hasStoryReady !== true && process.env.ADMIN_NOTIFICATION_EMAIL) {
    const mail = writerReadyEmail({
      name: after.m.firstName ?? "A writer",
      penName: after.m.writerProfile?.penName,
      country: after.m.countryName,
      email: after.m.email,
    });
    await sendMail({ ...mail, to: process.env.ADMIN_NOTIFICATION_EMAIL });
  }
  return getMemberState(memberId);
}

// ---------------------------------------------------------------- links & unsubscribe

async function issueAccessToken(memberId: string, purpose: "COMPLETE_PROFILE" | "MANAGE_PROFILE", ttlMs: number) {
  await prisma.waitlistAccessToken.updateMany({ where: { memberId, purpose, usedAt: null, revokedAt: null }, data: { revokedAt: new Date() } });
  const token = newOpaqueToken();
  await prisma.waitlistAccessToken.create({ data: { memberId, purpose, tokenHash: hashToken(token), expiresAt: new Date(Date.now() + ttlMs) } });
  return token;
}

/** Always resolves the same way so callers can't probe which emails are registered. */
export async function sendProfileLink(email: string) {
  const m = await prisma.waitlistMember.findUnique({ where: { email } });
  if (!m) return;
  const token = await issueAccessToken(m.id, "MANAGE_PROFILE", MANAGE_PROFILE_LINK_TTL_MS);
  await sendMail({ ...profileLinkEmail(`${SITE.url}/access?token=${token}`), to: m.email });
}

/** Single-use exchange of an emailed link for a member id (route then sets the session cookie). */
export async function consumeAccessToken(token: string) {
  const t = await prisma.waitlistAccessToken.findUnique({ where: { tokenHash: hashToken(token) } });
  if (!t || t.usedAt || t.revokedAt || t.expiresAt < new Date()) {
    throw new ServiceError("LINK_EXPIRED", "This link has expired or was already used. Request a new one.", 400);
  }
  const claimed = await prisma.waitlistAccessToken.updateMany({ where: { id: t.id, usedAt: null }, data: { usedAt: new Date() } });
  if (claimed.count !== 1) throw new ServiceError("LINK_EXPIRED", "This link has expired or was already used. Request a new one.", 400);
  return t.memberId;
}

export async function unsubscribeMember(memberId: string) {
  await prisma.waitlistMember.updateMany({
    where: { id: memberId },
    data: { marketingConsent: false, unsubscribedAt: new Date() },
  });
}

export const unsubscribeUrlFor = (memberId: string) => `${SITE.url}/unsubscribe?token=${encodeURIComponent(signUnsubscribe(memberId))}`;
