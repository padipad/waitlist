import { test } from "node:test";
import assert from "node:assert/strict";

process.env.WAITLIST_OTP_SECRET = "otp-secret-otp-secret-otp-secret-123";
process.env.WAITLIST_SIGNING_SECRET = "sign-secret-sign-secret-sign-secret-12";
process.env.DATABASE_URL = "postgresql://u:p@localhost:5432/x";

const crypto = await import("../src/lib/crypto");
const v = await import("../src/lib/validation");
const { csvCell } = await import("../src/lib/admin-members");
const { MILESTONES, COUNTRIES, GENRES } = await import("../src/lib/constants");

test("OTP is 6 digits and hash is keyed + email-bound", () => {
  for (let i = 0; i < 200; i++) assert.match(crypto.generateOtp(), /^\d{6}$/);
  const h = crypto.hashOtp("a@x.com", "123456");
  assert.ok(crypto.safeEqualHex(h, crypto.hashOtp("a@x.com", "123456")));
  assert.ok(!crypto.safeEqualHex(h, crypto.hashOtp("b@x.com", "123456")));
  assert.ok(!crypto.safeEqualHex(h, crypto.hashOtp("a@x.com", "654321")));
  assert.ok(!h.includes("123456"));
});

test("unsubscribe tokens verify and reject tampering", () => {
  const t = crypto.signUnsubscribe("member_1");
  assert.equal(crypto.verifyUnsubscribe(t), "member_1");
  assert.equal(crypto.verifyUnsubscribe(t.replace("member_1", "member_2")), null);
  assert.equal(crypto.verifyUnsubscribe("garbage"), null);
});

test("referral codes are 10 chars from an unambiguous alphabet and unique-ish", () => {
  const set = new Set(Array.from({ length: 500 }, () => crypto.newReferralCode()));
  assert.equal(set.size, 500);
  for (const c of set) assert.match(c, /^[2-9A-HJKMNP-Z]{10}$/);
});

test("email normalisation and validation", () => {
  assert.equal(v.emailSchema.parse("  Ada@Example.COM "), "ada@example.com");
  assert.ok(!v.emailSchema.safeParse("nope").success);
});

test("start schema: consent defaults to false (never pre-ticked)", () => {
  const r = v.startSchema.parse({ audience: "READER", email: "a@b.co" });
  assert.equal(r.marketingConsent, false);
});

test("verify schema rejects non 6-digit codes", () => {
  assert.ok(!v.verifySchema.safeParse({ email: "a@b.co", code: "12345" }).success);
  assert.ok(!v.verifySchema.safeParse({ email: "a@b.co", code: "12345a" }).success);
  assert.ok(v.verifySchema.safeParse({ email: "a@b.co", code: "012345" }).success);
});

test("profile schema accepts partial saves, rejects unknown genre/country", () => {
  assert.ok(v.profileSchema.safeParse({ firstName: "Ada" }).success);
  assert.ok(!v.profileSchema.safeParse({ reader: { favoriteGenres: ["not-a-genre"] } }).success);
  assert.ok(!v.profileSchema.safeParse({ countryCode: "US" }).success);
  assert.ok(v.profileSchema.safeParse({ countryCode: "NG", upgradeTo: "BOTH" }).success);
  assert.ok(!v.profileSchema.safeParse({ upgradeTo: "READER" }).success); // no downgrade via public API
});

test("CSV cells neutralise formula injection and escape quotes", () => {
  assert.equal(csvCell("=HYPERLINK(1)"), `"'=HYPERLINK(1)"`);
  assert.equal(csvCell("+1"), `"'+1"`);
  assert.equal(csvCell('say "hi"'), `"say ""hi"""`);
  assert.equal(csvCell(["a", "b"]), `"a; b"`);
  assert.equal(csvCell(null), `""`);
});

test("agreed milestones are 5/10/20 and Nigeria is listed first", () => {
  assert.deepEqual(MILESTONES.map((m) => m.threshold), [5, 10, 20]);
  assert.equal(COUNTRIES[0].code, "NG");
  assert.equal(COUNTRIES.length, 54); // the 54 African UN member states
  assert.equal(new Set(COUNTRIES.map((c) => c.code)).size, COUNTRIES.length);
  assert.equal(GENRES.at(-1)?.slug, "other");
});
