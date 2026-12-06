"use client";
import { useState } from "react";
import { COMPLETED_STORIES, COUNTRIES, GENRES, READING_FREQUENCY, WRITING_EXPERIENCE } from "@/lib/constants";
import type { MemberState } from "@/lib/types";
import { Alert, Chips, YesNo, api } from "@/components/ui";

export function ProfileForm({ member: initial, onSaved, onSkip, endpoint = "/api/waitlist/profile", admin = false }: { member: MemberState; onSaved?: (m: MemberState) => void; onSkip?: () => void; endpoint?: string; admin?: boolean }) {
  const [m, setM] = useState(initial);
  const [firstName, setFirstName] = useState(m.firstName ?? "");
  const [country, setCountry] = useState(m.countryCode ?? "");
  const [rGenres, setRGenres] = useState<string[]>(m.reader?.favoriteGenres ?? []);
  const [freq, setFreq] = useState<string | null>(m.reader?.readingFrequency ?? null);
  const [webNovels, setWebNovels] = useState<boolean | null>(m.reader?.currentlyReadsWebNovels ?? null);
  const [penName, setPenName] = useState(m.writer?.penName ?? "");
  const [exp, setExp] = useState<string | null>(m.writer?.writingExperience ?? null);
  const [wGenres, setWGenres] = useState<string[]>(m.writer?.genresWritten ?? []);
  const [stories, setStories] = useState<string | null>(m.writer?.completedStories ?? null);
  const [ready, setReady] = useState<boolean | null>(m.writer?.hasStoryReady ?? null);
  const [adminAudience, setAdminAudience] = useState<string>(m.audience);
  const [addReader, setAddReader] = useState(false);
  const [addWriter, setAddWriter] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  const audience = admin ? adminAudience : m.audience;
  const showReader = audience !== "WRITER" || addReader;
  const showWriter = audience !== "READER" || addWriter;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const body: Record<string, unknown> = {};
    if (firstName.trim()) body.firstName = firstName.trim();
    if (country) body.countryCode = country;
    if (admin) body.audience = adminAudience;
    else if (m.audience !== "BOTH" && (addReader || addWriter)) body.upgradeTo = "BOTH";
    if (showReader) body.reader = { favoriteGenres: rGenres, readingFrequency: freq, currentlyReadsWebNovels: webNovels };
    if (showWriter) body.writer = { penName: penName.trim() || null, writingExperience: exp, genresWritten: wGenres, completedStories: stories, hasStoryReady: ready };
    const r = await api<{ member: MemberState }>(endpoint, { method: "PATCH", body: JSON.stringify(body) });
    setBusy(false);
    if (!r.ok) {
      setMsg({ kind: "error", text: r.status === 401 ? "Your session expired. Use “Send me a new link” on the profile page to continue." : r.data.error ?? "Couldn't save." });
      return;
    }
    setM(r.data.member); setAddReader(false); setAddWriter(false);
    setMsg({ kind: "success", text: r.data.member.profileCompleted ? "Profile complete. Thank you!" : "Saved. You can finish the rest any time." });
    onSaved?.(r.data.member);
  }

  return (
    <form onSubmit={save} className="space-y-8" noValidate>
      <fieldset className="space-y-4">
        <legend className="font-serif text-xl font-bold">{admin ? "Contact" : "About you"}</legend>
        {admin && (
          <div><label className="label" htmlFor="aud">Audience</label>
            <select id="aud" className="field" value={adminAudience} onChange={(e) => setAdminAudience(e.target.value)}>
              <option value="READER">Reader</option><option value="WRITER">Writer</option><option value="BOTH">Both</option>
            </select></div>
        )}
        <div><label className="label" htmlFor="fn">First name</label>
          <input id="fn" className="field" autoComplete="given-name" maxLength={60} value={firstName} onChange={(e) => setFirstName(e.target.value)} /></div>
        <div><label className="label" htmlFor="country">Country</label>
          <select id="country" className="field" value={country} onChange={(e) => setCountry(e.target.value)}>
            <option value="">Select your country</option>
            {COUNTRIES.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
          </select></div>
      </fieldset>

      {showReader && (
        <fieldset className="space-y-4">
          <legend className="font-serif text-xl font-bold">As a reader</legend>
          <div><p className="label">Favourite genres</p><Chips multi label="Favourite genres" options={GENRES} value={rGenres} onChange={setRGenres} /></div>
          <div><p className="label">How often do you read?</p><Chips label="Reading frequency" options={READING_FREQUENCY} value={freq} onChange={setFreq} /></div>
          <div><p className="label">Do you currently read web novels?</p><YesNo label="Reads web novels" value={webNovels} onChange={setWebNovels} /></div>
        </fieldset>
      )}

      {showWriter && (
        <fieldset className="space-y-4">
          <legend className="font-serif text-xl font-bold">As a writer</legend>
          <div><label className="label" htmlFor="pen">Pen name <span className="hint font-normal">(optional)</span></label>
            <input id="pen" className="field" maxLength={60} value={penName} onChange={(e) => setPenName(e.target.value)} /></div>
          <div><p className="label">Writing experience</p><Chips label="Writing experience" options={WRITING_EXPERIENCE} value={exp} onChange={setExp} /></div>
          <div><p className="label">Genres you write</p><Chips multi label="Genres written" options={GENRES} value={wGenres} onChange={setWGenres} /></div>
          <div><p className="label">Completed stories</p><Chips label="Completed stories" options={COMPLETED_STORIES} value={stories} onChange={setStories} /></div>
          <div><p className="label">Do you have a story ready for publication?</p><YesNo label="Story ready" value={ready} onChange={setReady} />
            <p className="hint mt-2">Saying yes doesn’t guarantee publication or placement. It helps us plan our founding catalogue.</p></div>
        </fieldset>
      )}

      {!admin && m.audience === "READER" && !addWriter && <button type="button" className="btn btn-ghost" onClick={() => setAddWriter(true)}>I also write stories</button>}
      {!admin && m.audience === "WRITER" && !addReader && <button type="button" className="btn btn-ghost" onClick={() => setAddReader(true)}>I also read stories</button>}

      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <div className="flex flex-col gap-3 sm:flex-row">
        <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button>
        {onSkip && <button type="button" className="btn btn-ghost" onClick={onSkip}>Do it later</button>}
      </div>
      <p className="hint">All fields are optional to save, and you can come back to finish. We only ask for what we need.</p>
    </form>
  );
}
