"use client";
import { useState } from "react";
import { m } from "framer-motion";
import { AWARD_LABELS, MILESTONES } from "@/lib/constants";
import type { MemberState } from "@/lib/types";

export function ReferralCard({ member }: { member: MemberState }) {
  const [copied, setCopied] = useState(false);
  const url = member.referralUrl;
  const text = "I just joined the Padi Pad waitlist, a new home for African serialized fiction. Join me:";
  const next = MILESTONES.find((ms) => member.referralCount < ms.threshold);
  const tracks = member.audience === "BOTH" ? (["reader", "writer"] as const) : member.audience === "READER" ? (["reader"] as const) : (["writer"] as const);

  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* user can select the text */ }
  }
  async function nativeShare() {
    try { await navigator.share({ title: "Padi Pad", text, url }); } catch { /* cancelled */ }
  }

  return (
    <section className="card space-y-4 p-5" aria-labelledby="ref-h">
      <h3 id="ref-h" className="text-xl font-bold">Your share link</h3>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input readOnly aria-label="Your referral link" className="field flex-1 text-sm" value={url} onFocus={(e) => e.currentTarget.select()} />
        <button type="button" className="btn btn-primary" onClick={copy}>{copied ? "Copied ✓" : "Copy link"}</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <a className="btn btn-ghost !min-h-[44px]" target="_blank" rel="noopener noreferrer" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`}>Share on X</a>
        <a className="btn btn-ghost !min-h-[44px]" target="_blank" rel="noopener noreferrer" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}>Share on Facebook</a>
        {typeof navigator !== "undefined" && "share" in navigator && <button type="button" className="btn btn-ghost !min-h-[44px]" onClick={nativeShare}>More…</button>}
      </div>
      <div>
        <p className="font-semibold">{member.referralCount} verified {member.referralCount === 1 ? "referral" : "referrals"}</p>
        <p className="hint">{next ? `${next.threshold - member.referralCount} more to reach ${next.threshold}.` : "You’ve reached every milestone. Thank you!"} A referral counts once your friend verifies their email.</p>
      </div>
      <div>
        <div className="relative h-2.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={20} aria-valuenow={Math.min(member.referralCount, 20)} aria-label="Progress toward 20 verified referrals">
          <m.div className="h-full origin-left rounded-full bg-gradient-to-r from-gold to-orange" initial={{ scaleX: 0 }} animate={{ scaleX: Math.min(member.referralCount / 20, 1) }} transition={{ duration: 0.9, delay: 0.3, ease: "easeOut" }} />
          {[25, 50].map((p) => <span key={p} className="absolute top-0 h-full w-0.5 bg-ivory" style={{ left: `${p}%` }} />)}
        </div>
        <div className="relative mt-1 h-4 text-[11px] font-semibold text-muted" aria-hidden>
          <span className="absolute -translate-x-1/2" style={{ left: "25%" }}>5</span><span className="absolute -translate-x-1/2" style={{ left: "50%" }}>10</span><span className="absolute right-0">20</span>
        </div>
      </div>
      <ul className="space-y-2 text-sm">
        {MILESTONES.flatMap((ms) => tracks.map((t) => {
          const kind = ms[t];
          const earned = member.awards.some((a) => a.kind === kind);
          return (
            <li key={`${ms.threshold}-${t}`} className={`flex items-start gap-2 ${earned ? "font-semibold" : "text-muted"}`}>
              <span aria-hidden>{earned ? "✓" : "○"}</span>
              <span><span className="font-bold">{ms.threshold}</span> · {AWARD_LABELS[kind]}{earned && <span className="sr-only"> (earned)</span>}</span>
            </li>
          );
        }))}
      </ul>
      {member.awards.some((a) => a.kind) && null}
      <p className="hint">Recognition never guarantees publication, editorial approval or promotional placement.</p>
    </section>
  );
}
