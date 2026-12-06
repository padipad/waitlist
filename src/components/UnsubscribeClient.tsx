"use client";
import { useState } from "react";
import { Alert, api } from "@/components/ui";

export function UnsubscribeClient({ token }: { token: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  async function go() {
    setState("busy");
    const r = await api("/api/waitlist/unsubscribe", { method: "POST", body: JSON.stringify({ token }) });
    setState(r.ok ? "done" : "error");
  }
  if (state === "done") return <Alert kind="success">You’re unsubscribed from promotional email. You’re still on the Padi Pad waitlist.</Alert>;
  return (
    <div className="space-y-4">
      <p className="text-muted">This stops product updates and announcements. Your waitlist place stays.</p>
      {state === "error" && <Alert>This link isn’t valid.</Alert>}
      <button className="btn btn-primary" onClick={go} disabled={state === "busy"}>{state === "busy" ? "Working…" : "Confirm unsubscribe"}</button>
    </div>
  );
}
