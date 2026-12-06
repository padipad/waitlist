import Link from "next/link";
import { Logo } from "@/components/Logo";
import { SITE } from "@/lib/constants";

const Icon = {
  x: <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>,
  instagram: <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>,
};

/** tone="light" is for dark backgrounds (e.g. the closing band). */
export function SocialLinks({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const items = [
    { label: "X", url: SITE.x, icon: Icon.x }, { label: "Instagram", url: SITE.instagram, icon: Icon.instagram },
    { label: "Facebook", url: SITE.facebook }, { label: "TikTok", url: SITE.tiktok },
  ].filter((s) => s.url);
  if (!items.length) return <p className="hint">Social channels coming soon.</p>;
  const cls = tone === "light" ? "btn !min-h-[44px] border-2 border-ivory/60 text-ivory hover:bg-ivory/10" : "btn btn-ghost !min-h-[44px]";
  return (
    <ul className="flex flex-wrap gap-3">
      {items.map((s) => (
        <li key={s.label}><a className={cls} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={`Padi Pad on ${s.label} (opens in a new tab)`}>{"icon" in s && s.icon}{s.label}</a></li>
      ))}
    </ul>
  );
}

/** Direct ways to reach the team. Email appears only once NEXT_PUBLIC_SUPPORT_EMAIL is set. */
export function ContactOptions() {
  return (
    <ul className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
      <li><a className="btn btn-primary w-full sm:w-auto" href={SITE.x} target="_blank" rel="noopener noreferrer">{Icon.x}Message us on X</a></li>
      <li><a className="btn btn-primary w-full sm:w-auto" href={SITE.instagram} target="_blank" rel="noopener noreferrer">{Icon.instagram}Message us on Instagram</a></li>
      {SITE.supportEmail && <li><a className="btn btn-ghost w-full sm:w-auto" href={`mailto:${SITE.supportEmail}`}>Email {SITE.supportEmail}</a></li>}
    </ul>
  );
}

export function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ivory/90 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3" aria-label="Main">
        <Link href="/" aria-label="Padi Pad home"><Logo /></Link>
        <ul className="hidden items-center gap-6 text-sm font-semibold md:flex">
          <li><Link href="/#about" className="link-anim">About</Link></li>
          <li><Link href="/#updates" className="link-anim">Updates</Link></li>
          <li><Link href="/#faq" className="link-anim">FAQ</Link></li>
          <li><Link href="/#contact" className="link-anim">Contact</Link></li>
        </ul>
        <Link href="/join" className="btn btn-gold !min-h-[44px] !px-5 text-sm">Join waitlist</Link>
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-line bg-cream">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <Logo />
          <p className="mt-3 text-sm text-muted">{SITE.tagline}</p>
        </div>
        <div>
          <h2 className="font-sans text-sm font-bold uppercase tracking-wide">Follow</h2>
          <div className="mt-3"><SocialLinks /></div>
        </div>
        <div className="text-sm">
          <h2 className="font-sans text-sm font-bold uppercase tracking-wide">Contact & policies</h2>
          <ul className="mt-3 space-y-1 text-muted">
            <li><a className="underline" href={SITE.x} target="_blank" rel="noopener noreferrer">X: {SITE.xHandle}</a></li>
            <li><a className="underline" href={SITE.instagram} target="_blank" rel="noopener noreferrer">Instagram: {SITE.instagramHandle}</a></li>
            {SITE.supportEmail && <li><a className="underline" href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a></li>}
          </ul>
          <p className="mt-2 flex gap-4"><Link className="underline" href="/privacy">Privacy</Link><Link className="underline" href="/terms">Terms</Link></p>
        </div>
      </div>
      <p className="border-t border-line py-4 text-center text-xs text-muted">© {new Date().getFullYear()} Padi Pad. All rights reserved.</p>
    </footer>
  );
}
