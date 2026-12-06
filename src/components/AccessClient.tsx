"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, api } from "@/components/ui";
import { ProfileLinkRequest } from "@/components/ProfileLinkRequest";

export function AccessClient({ token }: { token: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function go() {
    setBusy(true); setError(null);
    const r = await api("/api/waitlist/access", { method: "POST", body: JSON.stringify({ token }) });
    if (r.ok) { router.replace("/profile"); router.refresh(); return; }
    setBusy(false); setError(r.data.error ?? "This link isn't valid.");
  }
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold sm:text-4xl">Continue to your profile</h1>
      <p className="text-muted">Tap below to open your Padi Pad waitlist profile on this device.</p>
      {error && <><Alert>{error}</Alert><ProfileLinkRequest /></>}
      {!error && <button className="btn btn-gold w-full" onClick={go} disabled={busy}>{busy ? "Opening…" : "Open my profile"}</button>}
    </div>
  );
}
