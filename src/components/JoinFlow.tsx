"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, m } from "framer-motion";
import { JourneyProgress } from "@/components/JourneyProgress";
import { WelcomeBurst } from "@/components/WelcomeBurst";
import { WelcomeGreeting } from "@/components/WelcomeGreeting";
import type { MemberState } from "@/lib/types";
import { ATTR_KEY, trackEvent } from "@/components/AttributionCapture";
import { SITE } from "@/lib/constants";
import { ProfileForm } from "@/components/ProfileForm";
import { ReferralCard } from "@/components/ReferralCard";
import { Alert, api } from "@/components/ui";

type Audience = "READER" | "WRITER" | "BOTH";
type Step = "role" | "email" | "code" | "done";

const ROLES: { value: Audience; title: string; blurb: string }[] = [
  { value: "READER", title: "Reader", blurb: "Discover and follow African serialized fiction." },
  { value: "WRITER", title: "Writer", blurb: "Publish your stories chapter by chapter." },
  { value: "BOTH", title: "Both", blurb: "I read and write." },
];

export function JoinFlow() {
  const [step, setStep] = useState<Step>("role");
  const [audience, setAudience] = useState<Audience | null>(null);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState(0);
  const [member, setMember] = useState<MemberState | null>(null);
  const [isNew, setIsNew] = useState(true);
  const [editing, setEditing] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    const as = new URLSearchParams(location.search).get("as")?.toUpperCase();
    if (as === "READER" || as === "WRITER" || as === "BOTH") { setAudience(as); setStep("email"); }
  }, []);
  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  function touch() { if (!started.current) { started.current = true; trackEvent("WAITLIST_FORM_STARTED"); } }

  function attribution() {
    try {
      const a = JSON.parse(localStorage.getItem(ATTR_KEY) ?? "{}");
      const p = new URLSearchParams(location.search);
      const ref = p.get("ref")?.toUpperCase() ?? a.ref;
      return { ref, utmSource: a.utmSource, utmMedium: a.utmMedium, utmCampaign: a.utmCampaign, source: ref ? "referral" : a.utmSource ?? "direct" };
    } catch { return {}; }
  }

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    if (!audience) return;
    setBusy(true); setError(null);
    const r = await api<{ resendAfterSeconds?: number }>("/api/waitlist/start", { method: "POST", body: JSON.stringify({ audience, email, marketingConsent: consent, attribution: attribution() }) });
    setBusy(false);
    if (!r.ok) { setError(r.data.error ?? "Couldn't send the code."); return; }
    setResendIn(r.data.resendAfterSeconds ?? 60); setCode(""); setStep("code");
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const r = await api<{ member: MemberState; isNew: boolean }>("/api/waitlist/verify", { method: "POST", body: JSON.stringify({ email, code }) });
    setBusy(false);
    if (!r.ok) { setError(r.data.error ?? "That code didn't work."); return; }
    setMember(r.data.member); setIsNew(r.data.isNew); setStep("done");
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <JourneyProgress step={step} />
      <AnimatePresence mode="wait" initial={false}>
      <m.div key={step} initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -28 }} transition={{ duration: 0.28, ease: "easeOut" }}>
      {step === "role" && (
        <section aria-labelledby="role-h">
          <WelcomeGreeting className="mb-2" />
          <h1 id="role-h" className="text-3xl font-bold sm:text-4xl">How would you like to join?</h1>
          <p className="mt-2 text-muted">Choose one. You can add the other later.</p>
          <div className="mt-6 grid gap-3">
            {ROLES.map((r) => (
              <button key={r.value} type="button" className="card card-lift flex min-h-[72px] flex-col items-start p-4 text-left transition hover:border-ink focus-visible:border-ink"
                onClick={() => { setAudience(r.value); setStep("email"); touch(); }}>
                <span className="font-serif text-xl font-bold">{r.title}</span><span className="text-muted">{r.blurb}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {step === "email" && (
        <form onSubmit={sendCode} className="space-y-5" noValidate>
          <h1 className="text-3xl font-bold sm:text-4xl">What’s your email?</h1>
          <p className="text-muted">Joining as <strong>{audience?.toLowerCase()}</strong>. <button type="button" className="underline" onClick={() => setStep("role")}>Change</button></p>
          <div><label className="label" htmlFor="email">Email address</label>
            <input id="email" type="email" inputMode="email" autoComplete="email" required className="field" value={email} onFocus={touch} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></div>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-ink" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            <span>Send me Padi Pad product updates and announcements by email. <span className="hint block">Optional. You can unsubscribe any time. Not required to join.</span></span>
          </label>
          {error && <Alert>{error}</Alert>}
          <button className="btn btn-primary w-full" disabled={busy || !email}>{busy ? "Sending code…" : "Send my code"}</button>
          <p className="hint">We’ll email a 6-digit code to confirm it’s you. No password needed. See our <Link className="underline" href="/privacy">privacy notice</Link>.</p>
        </form>
      )}

      {step === "code" && (
        <form onSubmit={verify} className="space-y-5" noValidate>
          <h1 className="text-3xl font-bold sm:text-4xl">Check your email</h1>
          <p className="text-muted">If that address can join, we’ve sent a 6-digit code to <strong>{email}</strong>. It expires in 10 minutes.</p>
          <div><label className="label" htmlFor="code">Verification code</label>
            <input id="code" className="field text-center font-serif text-3xl tracking-[0.5em]" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} autoFocus value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} aria-describedby="code-hint" />
            <p id="code-hint" className="hint mt-1">Can’t see it? Check spam or promotions.</p></div>
          {error && <Alert>{error}</Alert>}
          <button className="btn btn-primary w-full" disabled={busy || code.length !== 6}>{busy ? "Verifying…" : "Verify and join"}</button>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <button type="button" className="underline disabled:no-underline disabled:opacity-60" disabled={resendIn > 0 || busy} onClick={() => sendCode()}>{resendIn > 0 ? `Resend code in ${resendIn}s` : "Resend code"}</button>
            <button type="button" className="underline" onClick={() => { setStep("email"); setError(null); }}>Use a different email</button>
          </div>
        </form>
      )}

      {step === "done" && member && (
        <div className="space-y-6">
          <div role="status">
            <div className="mb-3 flex items-center gap-4"><WelcomeBurst /><WelcomeGreeting /></div>
            <p className="inline-block rounded-full bg-leaf/15 px-3 py-1 text-sm font-bold text-leaf">✓ Email verified</p>
            <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{isNew ? "You’re on the Padi Pad waitlist" : "Welcome back to Padi Pad"}</h1>
            <p className="mt-2 text-muted">{isNew ? "We’ve emailed you a welcome note with a secure link to finish your profile any time." : "Here’s where you stand. You can update your profile below."}
              {" "}You’re on the list as <strong>{member.audience === "BOTH" ? "a reader and a writer" : member.audience === "READER" ? "a reader" : "a writer"}</strong>.</p>
          </div>

          {!editing ? (
            <section className="card space-y-3 p-5">
              <h2 className="text-xl font-bold">{member.profileCompleted ? "Profile complete" : "Tell us a little more?"}</h2>
              <p className="text-muted">{member.profileCompleted ? "You can edit it whenever you like." : "Optional, takes about a minute. It helps us shape the launch catalogue."}</p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <button className="btn btn-gold" onClick={() => { setEditing(true); trackEvent("PROFILE_STARTED"); }}>{member.profileCompleted ? "Edit profile" : "Complete profile now"}</button>
                {!member.profileCompleted && <p className="self-center text-sm text-muted">or skip. We’ve emailed you a link for later.</p>}
              </div>
            </section>
          ) : (
            <section className="card p-5"><ProfileForm member={member} onSaved={setMember} onSkip={() => setEditing(false)} /></section>
          )}

          <ReferralCard member={member} />
          <p className="text-center text-sm text-muted">Follow along: <a className="font-semibold underline" href={SITE.x} target="_blank" rel="noopener noreferrer">X</a> · <a className="font-semibold underline" href={SITE.instagram} target="_blank" rel="noopener noreferrer">Instagram</a></p>
          <p className="text-center text-sm"><Link href="/" className="underline">Back to the homepage</Link></p>
        </div>
      )}
      </m.div>
      </AnimatePresence>
    </div>
  );
}
