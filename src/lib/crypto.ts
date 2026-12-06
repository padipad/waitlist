import { createHmac, randomBytes, randomInt, timingSafeEqual, createHash } from "node:crypto";

function secret(name: "WAITLIST_OTP_SECRET" | "WAITLIST_SIGNING_SECRET") {
  const v = process.env[name];
  if (!v || v.length < 24) throw new Error(`${name} must be set to a long random value.`);
  return v;
}

export const generateOtp = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

export const hashOtp = (email: string, code: string) =>
  createHmac("sha256", secret("WAITLIST_OTP_SECRET")).update(`${email}:${code}`).digest("hex");

export function safeEqualHex(a: string, b: string) {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Opaque random token for links/cookies. Only the hash is stored. */
export const newOpaqueToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) =>
  createHmac("sha256", secret("WAITLIST_SIGNING_SECRET")).update(token).digest("hex");

// Non-guessable referral code: 10 chars from an unambiguous alphabet (~50 bits).
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export function newReferralCode(len = 10) {
  let out = "";
  for (let i = 0; i < len; i++) out += ALPHABET[randomInt(0, ALPHABET.length)];
  return out;
}

/** Signed, non-expiring unsubscribe token (unsubscribing must always work). */
export function signUnsubscribe(memberId: string) {
  const sig = createHmac("sha256", secret("WAITLIST_SIGNING_SECRET")).update(`unsub:${memberId}`).digest("base64url");
  return `${memberId}.${sig}`;
}
export function verifyUnsubscribe(token: string): string | null {
  const [id, sig] = token.split(".");
  if (!id || !sig) return null;
  const expected = createHmac("sha256", secret("WAITLIST_SIGNING_SECRET")).update(`unsub:${id}`).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}

/** Privacy: rate-limit keys and analytics visitor keys are hashed, never raw. */
export const hashForKey = (value: string) =>
  createHash("sha256").update(`${process.env.WAITLIST_SIGNING_SECRET ?? ""}|${value}`).digest("hex").slice(0, 32);
