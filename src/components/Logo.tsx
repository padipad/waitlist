// The official mark lives in /public/logo.svg (traced from the supplied artwork).
// An <img> keeps ~5 KB of path data out of every page's HTML and lets the browser cache it.
export function LogoMark({ size = 36 }: { size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logo.svg" width={size} height={size} alt="" aria-hidden="true" decoding="async" className="shrink-0" />;
}
export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark />
      <span className="font-serif text-xl font-bold">Padi Pad</span>
    </span>
  );
}
