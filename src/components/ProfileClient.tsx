"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { MemberState } from "@/lib/types";
import { ProfileForm } from "@/components/ProfileForm";
import { ReferralCard } from "@/components/ReferralCard";
import { Alert, api } from "@/components/ui";

export function ProfileClient({ member }: { member: MemberState }) {
  const router = useRouter();
  const [m, setM] = useState(member);
  const [msg, setMsg] = useState<string | null>(null);
  async function unsubscribe() {
    const r = await api("/api/waitlist/unsubscribe", { method: "POST", body: "{}" });
    if (r.ok) { setM({ ...m, marketingConsent: false }); setMsg("You’re unsubscribed from promotional email. You’re still on the waitlist."); }
  }
  async function signOut() { await api("/api/waitlist/session", { method: "DELETE" }); router.push("/"); router.refresh(); }
  return (
    <div className="space-y-8">
      <div><h1 className="text-3xl font-bold sm:text-4xl">Your waitlist profile</h1><p className="mt-1 text-muted">{m.email}</p></div>
      <section className="card p-5"><ProfileForm member={m} onSaved={setM} /></section>
      <ReferralCard member={m} />
      <section className="card space-y-3 p-5">
        <h2 className="text-xl font-bold">Email preferences</h2>
        <p className="text-muted">Promotional updates: <strong>{m.marketingConsent ? "on" : "off"}</strong>. Service messages like verification codes are separate.</p>
        {m.marketingConsent && <button className="btn btn-ghost" onClick={unsubscribe}>Unsubscribe from updates</button>}
        {msg && <Alert kind="success">{msg}</Alert>}
      </section>
      <button className="underline text-sm" onClick={signOut}>Sign out of this device</button>
    </div>
  );
}
