"use client";
import { useState } from "react";
import { Alert, api } from "@/components/ui";

export function ProfileLinkRequest() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await api<{ message?: string }>("/api/waitlist/profile-link", { method: "POST", body: JSON.stringify({ email }) });
    setBusy(false);
    setMsg(r.ok ? { kind: "success", text: r.data.message ?? "Check your email." } : { kind: "error", text: r.data.error ?? "Couldn't send." });
  }
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <div><label className="label" htmlFor="pl-email">Your waitlist email</label>
        <input id="pl-email" type="email" autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <button className="btn btn-primary w-full" disabled={busy || !email}>{busy ? "Sending…" : "Send me a secure link"}</button>
    </form>
  );
}
