"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { AWARD_LABELS, COUNTRIES } from "@/lib/constants";
import { Alert, api } from "@/components/ui";

export function AdminSignOut() {
  const router = useRouter();
  return <button className="underline" onClick={async () => { await authClient.signOut(); router.push("/admin/login"); router.refresh(); }}>Sign out</button>;
}

export function AwardControls({ memberId, held, track }: { memberId: string; held: string[]; track: "READER" | "WRITER" | "BOTH" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const kinds = Object.keys(AWARD_LABELS).filter((k) => track === "BOTH" || (track === "READER") === k.includes("READER"));
  async function act(kind: string, action: "assign" | "revoke") {
    setBusy(true);
    await api("/api/admin/founding-awards", { method: "POST", body: JSON.stringify({ memberId, kind, action }) });
    setBusy(false); router.refresh();
  }
  return (
    <ul className="space-y-2">
      {kinds.map((k) => (
        <li key={k} className="flex items-center justify-between gap-3 text-sm">
          <span className={held.includes(k) ? "font-semibold" : "text-muted"}>{held.includes(k) ? "✓ " : ""}{AWARD_LABELS[k]}</span>
          <button className="btn btn-ghost !min-h-[36px] !px-3 text-xs" disabled={busy} onClick={() => act(k, held.includes(k) ? "revoke" : "assign")}>{held.includes(k) ? "Revoke" : "Assign"}</button>
        </li>
      ))}
    </ul>
  );
}

export function DeleteMember({ memberId }: { memberId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function del() {
    if (!confirm("Permanently delete this member and their profile data? This can't be undone.")) return;
    setBusy(true);
    const r = await api(`/api/admin/waitlist/${memberId}`, { method: "DELETE" });
    if (r.ok) { router.push("/admin/members"); router.refresh(); } else setBusy(false);
  }
  return <button className="btn btn-ghost !border-orange !text-orange" onClick={del} disabled={busy}>Delete member</button>;
}

type Post = { id: string; title: string; excerpt: string | null; body: string; status: "DRAFT" | "PUBLISHED" };
export function UpdatesManager({ posts }: { posts: Post[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Post | null>(null);
  const [title, setTitle] = useState(""); const [excerpt, setExcerpt] = useState(""); const [body, setBody] = useState("");
  const [msg, setMsg] = useState<string | null>(null); const [busy, setBusy] = useState(false);

  function load(p: Post | null) { setEditing(p); setTitle(p?.title ?? ""); setExcerpt(p?.excerpt ?? ""); setBody(p?.body ?? ""); setMsg(null); }
  async function save(status: "DRAFT" | "PUBLISHED") {
    setBusy(true); setMsg(null);
    const payload = JSON.stringify({ title, excerpt, body, status });
    const r = editing ? await api(`/api/admin/updates/${editing.id}`, { method: "PATCH", body: payload }) : await api("/api/admin/updates", { method: "POST", body: payload });
    setBusy(false);
    if (!r.ok) { setMsg(r.data.error ?? "Couldn't save."); return; }
    load(null); router.refresh();
  }
  async function remove(id: string) {
    if (!confirm("Delete this update?")) return;
    await api(`/api/admin/updates/${id}`, { method: "DELETE" }); if (editing?.id === id) load(null); router.refresh();
  }
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="card space-y-4 p-5">
        <h2 className="text-xl font-bold">{editing ? "Edit update" : "New update"}</h2>
        <div><label className="label" htmlFor="ut">Title</label><input id="ut" className="field" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={140} /></div>
        <div><label className="label" htmlFor="ux">Short excerpt</label><input id="ux" className="field" value={excerpt} onChange={(e) => setExcerpt(e.target.value)} maxLength={300} /></div>
        <div><label className="label" htmlFor="ub">Body <span className="hint font-normal">(plain text; blank line = new paragraph)</span></label>
          <textarea id="ub" className="field min-h-48" value={body} onChange={(e) => setBody(e.target.value)} /></div>
        {msg && <Alert>{msg}</Alert>}
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-ghost" disabled={busy || !title || !body} onClick={() => save("DRAFT")}>Save draft</button>
          <button className="btn btn-primary" disabled={busy || !title || !body} onClick={() => save("PUBLISHED")}>{editing?.status === "PUBLISHED" ? "Save & keep published" : "Publish"}</button>
          {editing && <button className="btn btn-ghost" onClick={() => load(null)}>Cancel</button>}
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-bold">All updates</h2>
        {posts.length === 0 && <p className="text-muted">Nothing yet.</p>}
        {posts.map((p) => (
          <div key={p.id} className="card flex items-center justify-between gap-3 p-4">
            <div><p className="font-semibold">{p.title}</p><p className={`text-xs font-bold ${p.status === "PUBLISHED" ? "text-leaf" : "text-muted"}`}>{p.status}</p></div>
            <div className="flex gap-2">
              <button className="btn btn-ghost !min-h-[36px] !px-3 text-xs" onClick={() => load(p)}>Edit</button>
              {p.status === "PUBLISHED" && <button className="btn btn-ghost !min-h-[36px] !px-3 text-xs" onClick={async () => { await api(`/api/admin/updates/${p.id}`, { method: "PATCH", body: JSON.stringify({ title: p.title, excerpt: p.excerpt, body: p.body, status: "DRAFT" }) }); router.refresh(); }}>Unpublish</button>}
              <button className="btn btn-ghost !min-h-[36px] !px-3 text-xs" onClick={() => remove(p.id)}>Delete</button>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}

export function CampaignForm() {
  const [f, setF] = useState({ name: "", subject: "", body: "", audience: "ALL", country: "", writersWithStoryReady: false, foundingOnly: false });
  const [count, setCount] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const payload = (send: boolean) => JSON.stringify({ ...f, country: f.country || undefined, send });
  async function preview() {
    setBusy(true); setMsg(null);
    const r = await api<{ count: number }>("/api/admin/campaigns", { method: "POST", body: payload(false) });
    setBusy(false); r.ok ? setCount(r.data.count) : setMsg({ kind: "error", text: r.data.error ?? "Failed." });
  }
  async function send() {
    if (!confirm(`Send "${f.subject}" to ${count} opted-in members via Brevo?`)) return;
    setBusy(true); setMsg(null);
    const r = await api<{ count: number }>("/api/admin/campaigns", { method: "POST", body: payload(true) });
    setBusy(false);
    setMsg(r.ok ? { kind: "success", text: `Sent to ${r.data.count} members.` } : { kind: "error", text: r.data.error ?? "Failed." });
  }
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => { setF({ ...f, [k]: v }); setCount(null); };
  return (
    <section className="card max-w-2xl space-y-4 p-5">
      <Alert kind="info">Only members who opted in and haven’t unsubscribed can ever be included. This filter is enforced on the server.</Alert>
      <div><label className="label" htmlFor="cn">Campaign name (internal)</label><input id="cn" className="field" value={f.name} onChange={(e) => set("name", e.target.value)} /></div>
      <div><label className="label" htmlFor="cs">Subject</label><input id="cs" className="field" value={f.subject} onChange={(e) => set("subject", e.target.value)} /></div>
      <div><label className="label" htmlFor="cb">Message <span className="hint font-normal">(plain text; an unsubscribe link is added automatically)</span></label>
        <textarea id="cb" className="field min-h-40" value={f.body} onChange={(e) => set("body", e.target.value)} /></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label" htmlFor="ca">Audience</label>
          <select id="ca" className="field" value={f.audience} onChange={(e) => set("audience", e.target.value)}>
            <option value="ALL">Everyone opted in</option><option value="READER">Readers (incl. both)</option><option value="WRITER">Writers (incl. both)</option><option value="BOTH">Both only</option></select></div>
        <div><label className="label" htmlFor="cc">Country</label>
          <select id="cc" className="field" value={f.country} onChange={(e) => set("country", e.target.value)}><option value="">All countries</option>{COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}</select></div>
      </div>
      <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5 accent-ink" checked={f.writersWithStoryReady} onChange={(e) => set("writersWithStoryReady", e.target.checked)} />Only writers with a story ready</label>
      <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="h-5 w-5 accent-ink" checked={f.foundingOnly} onChange={(e) => set("foundingOnly", e.target.checked)} />Only founding members (any award)</label>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-ghost" disabled={busy} onClick={preview}>Preview audience size</button>
        <button className="btn btn-primary" disabled={busy || !count || !f.name || !f.subject || f.body.length < 10} onClick={send}>Send via Brevo</button>
        {count !== null && <span className="text-sm font-semibold">{count} recipient{count === 1 ? "" : "s"}</span>}
      </div>
    </section>
  );
}
