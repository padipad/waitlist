// Needs a database with the schema applied. Run:  TEST_DATABASE_URL=postgresql://... npm run test:integration
import assert from "node:assert/strict";
import { test, after } from "node:test";

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL!;
process.env.WAITLIST_OTP_SECRET = "otp-secret-otp-secret-otp-secret-123";
process.env.WAITLIST_SIGNING_SECRET = "sign-secret-sign-secret-sign-secret-12";
process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
process.env.ADMIN_NOTIFICATION_EMAIL = "founder@example.com";
delete process.env.RESEND_API_KEY; // dev mail fallback prints to console, which we capture

const { prisma } = await import("../src/lib/prisma");
const W = await import("../src/lib/waitlist");
const { rateLimit } = await import("../src/lib/rate-limit");

const mails: { to: string; text: string }[] = [];
const origLog = console.log;
console.log = (...a: unknown[]) => {
  const s = a.join(" ");
  const to = /\[dev email\] to=(\S+)/.exec(s)?.[1];
  if (to) mails.push({ to, text: s }); else origLog(...a);
};
const lastCode = (to: string) => /Your code: (\d{6})/.exec([...mails].reverse().find((m) => m.to === to && /Your code/.test(m.text))!.text)![1];
const mailsTo = (to: string) => mails.filter((m) => m.to === to);

async function reset() {
  for (const t of ["waitlist_analytics_event", "founding_award", "referral", "waitlist_access_token", "waitlist_member_session", "reader_profile", "writer_profile", "waitlist_verification", "waitlist_member", "rate_limit"])
    await prisma.$executeRawUnsafe(`DELETE FROM ${t}`);
  mails.length = 0;
}
async function join(email: string, audience: "READER" | "WRITER" | "BOTH" = "READER", ref?: string, marketing = false) {
  await W.startRegistration({ email, audience, marketingConsent: marketing, attribution: ref ? { ref } : undefined });
  return W.verifyRegistration({ email, code: lastCode(email) });
}
after(async () => { await prisma.$disconnect(); });

test("join: wrong code increments attempts; right code creates member + profile shell + welcome email", async () => {
  await reset();
  await W.startRegistration({ email: "ada@x.com", audience: "BOTH", marketingConsent: false });
  const good = lastCode("ada@x.com");
  const wrong = good === "000000" ? "111111" : "000000";
  await assert.rejects(W.verifyRegistration({ email: "ada@x.com", code: wrong }), /incorrect or has expired/);
  assert.equal((await prisma.waitlistVerification.findUnique({ where: { email: "ada@x.com" } }))!.attemptsUsed, 1);
  assert.equal(await prisma.waitlistMember.count(), 0, "no member before verification");
  const r = await W.verifyRegistration({ email: "ada@x.com", code: good });
  assert.equal(r.isNew, true);
  const m = await prisma.waitlistMember.findUniqueOrThrow({ where: { email: "ada@x.com" }, include: { readerProfile: true, writerProfile: true } });
  assert.ok(m.readerProfile && m.writerProfile, "BOTH gets both profile shells");
  assert.equal(m.marketingConsent, false);
  assert.match(m.referralCode, /^[2-9A-HJKMNP-Z]{10}$/);
  assert.equal(await prisma.waitlistVerification.count(), 0, "code row consumed");
  assert.ok(mailsTo("ada@x.com").some((x) => /on the Padi Pad waitlist/.test(x.text)), "welcome email sent");
  await assert.rejects(W.verifyRegistration({ email: "ada@x.com", code: good }), /incorrect or has expired/, "code is single use");
});

test("resend cooldown does not issue a new code; lockout after 5 bad attempts", async () => {
  await reset();
  const a = await W.startRegistration({ email: "c@x.com", audience: "READER", marketingConsent: false });
  assert.ok(a.resendAfterSeconds >= 55);
  const first = lastCode("c@x.com");
  const b = await W.startRegistration({ email: "c@x.com", audience: "READER", marketingConsent: false });
  assert.ok(b.resendAfterSeconds <= 60);
  assert.equal(mailsTo("c@x.com").filter((m) => /Your code/.test(m.text)).length, 1, "no second email inside cooldown");
  const wrong = first === "000000" ? "111111" : "000000";
  for (let i = 0; i < 5; i++) await assert.rejects(W.verifyRegistration({ email: "c@x.com", code: wrong }));
  await assert.rejects(W.verifyRegistration({ email: "c@x.com", code: first }), /Too many incorrect attempts/);
});

test("rotating the code invalidates the previous one; expired codes are rejected", async () => {
  await reset();
  await W.startRegistration({ email: "r@x.com", audience: "READER", marketingConsent: false });
  const old = lastCode("r@x.com");
  await prisma.waitlistVerification.update({ where: { email: "r@x.com" }, data: { lastSentAt: new Date(Date.now() - 120_000) } });
  await W.startRegistration({ email: "r@x.com", audience: "READER", marketingConsent: false });
  const fresh = lastCode("r@x.com");
  if (old !== fresh) await assert.rejects(W.verifyRegistration({ email: "r@x.com", code: old }));
  await prisma.waitlistVerification.update({ where: { email: "r@x.com" }, data: { expiresAt: new Date(Date.now() - 1000) } });
  await assert.rejects(W.verifyRegistration({ email: "r@x.com", code: fresh }), /expired/);
});

test("concurrent verifies of one code: exactly one wins, one member", async () => {
  await reset();
  await W.startRegistration({ email: "p@x.com", audience: "READER", marketingConsent: false });
  const code = lastCode("p@x.com");
  const res = await Promise.allSettled([1, 2, 3].map(() => W.verifyRegistration({ email: "p@x.com", code })));
  assert.equal(res.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(await prisma.waitlistMember.count(), 1);
});

test("referrals: counted once, only for new verified members; milestone 5 awards once and is idempotent", async () => {
  await reset();
  await join("ref@x.com", "READER");
  const referrer = await prisma.waitlistMember.findUniqueOrThrow({ where: { email: "ref@x.com" } });
  for (let i = 1; i <= 4; i++) await join(`f${i}@x.com`, "READER", referrer.referralCode);
  assert.equal(await prisma.referral.count({ where: { referrerId: referrer.id } }), 4);
  assert.equal(await prisma.foundingAward.count(), 0);
  // existing verified member "joins" again via the referral link: no credit, no duplicate member
  const again = await join("f1@x.com", "READER", referrer.referralCode);
  assert.equal(again.isNew, false);
  assert.equal(await prisma.referral.count({ where: { referrerId: referrer.id } }), 4);
  assert.equal(await prisma.waitlistMember.count({ where: { email: "f1@x.com" } }), 1);
  // unverified signup doesn't count
  await W.startRegistration({ email: "pending@x.com", audience: "READER", marketingConsent: false, attribution: { ref: referrer.referralCode } });
  assert.equal(await prisma.referral.count({ where: { referrerId: referrer.id } }), 4);
  await join("f5@x.com", "READER", referrer.referralCode);
  const awards = await prisma.foundingAward.findMany();
  assert.deepEqual(awards.map((a) => a.kind), ["FOUNDING_READER_RECOGNITION"]);
  await W.syncMilestoneAwards(referrer.id); await W.syncMilestoneAwards(referrer.id);
  assert.equal(await prisma.foundingAward.count(), 1, "recount never duplicates");
  // unknown / garbage referral code is ignored gracefully
  await join("z@x.com", "READER", "NOPE123456");
  assert.equal(await prisma.referral.count(), 5);
});

test("BOTH referrer earns both tracks; writer track uses writer wording", async () => {
  await reset();
  await join("both@x.com", "BOTH");
  const b = await prisma.waitlistMember.findUniqueOrThrow({ where: { email: "both@x.com" } });
  for (let i = 1; i <= 5; i++) await join(`g${i}@x.com`, "READER", b.referralCode);
  const kinds = (await prisma.foundingAward.findMany()).map((a) => a.kind).sort();
  assert.deepEqual(kinds, ["FOUNDING_READER_RECOGNITION", "FOUNDING_WRITER_RECOGNITION"]);
});

test("existing email: same response shape, MANAGE_PROFILE purpose, no welcome email, consent only turns on if re-opted-in", async () => {
  await reset();
  await join("e@x.com", "READER");
  mails.length = 0;
  const r = await W.startRegistration({ email: "e@x.com", audience: "WRITER", marketingConsent: false });
  assert.ok(typeof r.resendAfterSeconds === "number");
  assert.equal((await prisma.waitlistVerification.findUniqueOrThrow({ where: { email: "e@x.com" } })).purpose, "MANAGE_PROFILE");
  const v = await W.verifyRegistration({ email: "e@x.com", code: lastCode("e@x.com") });
  assert.equal(v.isNew, false);
  assert.ok(!mailsTo("e@x.com").some((m) => /on the Padi Pad waitlist/.test(m.text)), "no second welcome");
  const m = await prisma.waitlistMember.findUniqueOrThrow({ where: { email: "e@x.com" } });
  assert.equal(m.audience, "READER", "audience unchanged by re-join; upgrade happens in profile");
  assert.equal(m.marketingConsent, false);
});

test("unsubscribe keeps membership, consent off; re-opt-in turns it on again", async () => {
  await reset();
  const j = await join("u@x.com", "READER", undefined, true);
  assert.equal((await prisma.waitlistMember.findUniqueOrThrow({ where: { id: j.memberId } })).marketingConsent, true);
  await W.unsubscribeMember(j.memberId);
  let m = await prisma.waitlistMember.findUniqueOrThrow({ where: { id: j.memberId } });
  assert.equal(m.marketingConsent, false); assert.ok(m.unsubscribedAt);
  await join("u@x.com", "READER", undefined, false);
  m = await prisma.waitlistMember.findUniqueOrThrow({ where: { id: j.memberId } });
  assert.equal(m.marketingConsent, false, "stays off unless actively re-opted-in");
  await join("u@x.com", "READER", undefined, true);
  m = await prisma.waitlistMember.findUniqueOrThrow({ where: { id: j.memberId } });
  assert.equal(m.marketingConsent, true); assert.equal(m.unsubscribedAt, null);
});

test("progressive profile: partial saves, independent completion, upgrade-only, story-ready notifies founder once", async () => {
  await reset();
  const j = await join("w@x.com", "WRITER");
  let s = await W.saveProfile(j.memberId, { firstName: "Wale" });
  assert.equal(s!.profileCompleted, false);
  await assert.rejects(W.saveProfile(j.memberId, { reader: { favoriteGenres: ["romance"] } }), /Add reader interest first/);
  s = await W.saveProfile(j.memberId, { countryCode: "NG", writer: { writingExperience: "ONE_TO_3_YEARS", genresWritten: ["fantasy"], completedStories: "ONE_TO_2", hasStoryReady: true } });
  assert.equal(s!.profileCompleted, true); assert.equal(s!.writer!.completed, true);
  assert.equal(mailsTo("founder@example.com").length, 1, "founder notified");
  await W.saveProfile(j.memberId, { writer: { hasStoryReady: true } });
  assert.equal(mailsTo("founder@example.com").length, 1, "…but only the first time");
  s = await W.saveProfile(j.memberId, { upgradeTo: "BOTH" });
  assert.equal(s!.audience, "BOTH"); assert.equal(s!.profileCompleted, false, "new reader half is still incomplete");
  s = await W.saveProfile(j.memberId, { reader: { favoriteGenres: ["romance"], readingFrequency: "WEEKLY", currentlyReadsWebNovels: false } });
  assert.equal(s!.profileCompleted, true);
});

test("profile link: generic for unknown email; token is single-use and expires", async () => {
  await reset();
  await W.sendProfileLink("ghost@x.com");
  assert.equal(await prisma.waitlistAccessToken.count(), 0);
  assert.equal(mails.length, 0, "no email to non-members");
  const j = await join("l@x.com", "READER");
  mails.length = 0;
  await W.sendProfileLink("l@x.com");
  const token = /access\?token=([\w-]+)/.exec(mailsTo("l@x.com")[0].text)![1];
  assert.equal(await W.consumeAccessToken(token), j.memberId);
  await assert.rejects(W.consumeAccessToken(token), /expired or was already used/);
  await W.sendProfileLink("l@x.com");
  const t2 = /access\?token=([\w-]+)/.exec([...mailsTo("l@x.com")].pop()!.text)![1];
  await prisma.waitlistAccessToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
  await assert.rejects(W.consumeAccessToken(t2), /expired/);
});

test("deleting a referrer anonymises referrals (SetNull) and keeps the referred member", async () => {
  await reset();
  const a = await join("del@x.com", "READER");
  const code = (await prisma.waitlistMember.findUniqueOrThrow({ where: { id: a.memberId } })).referralCode;
  await join("kid@x.com", "READER", code);
  await prisma.waitlistMember.delete({ where: { id: a.memberId } });
  const ref = await prisma.referral.findFirstOrThrow();
  assert.equal(ref.referrerId, null);
  assert.equal(await prisma.waitlistMember.count({ where: { email: "kid@x.com" } }), 1);
});

test("rate limiter: allows up to the limit then blocks; window resets", async () => {
  await reset();
  const r = [];
  for (let i = 0; i < 5; i++) r.push(await rateLimit("t:key", 3, 3600));
  assert.deepEqual(r, [true, true, true, false, false]);
  await prisma.$executeRawUnsafe(`UPDATE rate_limit SET "windowStart" = "windowStart" - interval '2 hours'`);
  assert.equal(await rateLimit("t:key", 3, 3600), true);
  const par = await Promise.all(Array.from({ length: 10 }, () => rateLimit("t:par", 4, 60)));
  assert.equal(par.filter(Boolean).length, 4, "atomic under concurrency");
});
