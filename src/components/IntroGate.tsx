"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { LOGO } from "@/lib/logo";

/** true once the landing page may play its own entrance animations (after the intro opens). */
export const IntroContext = createContext(true);
export const useIntroReady = () => useContext(IntroContext);

type Mode = "hybrid" | "scroll" | "timed";
/**
 * hybrid (default): opens on scroll / swipe / tap / key, OR by itself after `autoOpenMs`.
 * scroll: waits for the visitor (they can always press Skip).
 * timed: opens by itself after `autoOpenMs`, ignoring scroll.
 */
export function IntroGate({ children, mode = "hybrid", autoOpenMs = 2400 }: { children: React.ReactNode; mode?: Mode; autoOpenMs?: number }) {
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(false);
  const [gone, setGone] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    // Set by the pre-paint script: absent when already seen this session, reduced motion, or deep link.
    if (!html.classList.contains("pp-intro-active")) { setReady(true); setGone(true); return; }

    let cancelled = false;
    let cleanup = () => {};
    (async () => {
      const { gsap } = await import("gsap"); // only downloaded on a visitor's first view this session
      const root = rootRef.current;
      if (cancelled || !root) return;
      (window as unknown as { __ppIntro?: boolean }).__ppIntro = true;
      setActive(true);

      let opened = false, pending = false, timer: ReturnType<typeof setTimeout> | undefined;
      const listeners: [EventTarget, string, EventListener, AddEventListenerOptions?][] = [];
      const on = (t: EventTarget, e: string, fn: EventListener, o?: AddEventListenerOptions) => { t.addEventListener(e, fn, o); listeners.push([t, e, fn, o]); };

      const ctx = gsap.context(() => {
        const ring = root.querySelector<SVGGeometryElement>("[data-ring]");
        const len = ring?.getTotalLength() ?? 420;

        const entrance = gsap.timeline({ defaults: { ease: "power3.out" } });
        entrance
          .fromTo("[data-glow]", { opacity: 0 }, { opacity: 1, duration: 1.2 }, 0)
          .fromTo("[data-ring]", { strokeDasharray: len, strokeDashoffset: len, opacity: 1 }, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" }, 0)
          .fromTo("[data-orbit]", { opacity: 0 }, { opacity: 0.55, duration: 1 }, 0.2)
          .fromTo("[data-disc]", { scale: 0, opacity: 0, transformOrigin: "50% 50%" }, { scale: 1, opacity: 1, duration: 0.8, ease: "back.out(1.7)" }, 0.25)
          .fromTo("[data-body]", { opacity: 0, y: 14, scale: 0.92, transformOrigin: "50% 100%" }, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "back.out(1.6)" }, 0.7)
          .fromTo("[data-page]", { opacity: 0, x: -10, y: 10 }, { opacity: 1, x: 0, y: 0, duration: 0.45, stagger: 0.12 }, 1.0)
          .fromTo("[data-letter]", { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.5, stagger: 0.05 }, 1.0)
          .fromTo("[data-tagline]", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.6 }, 1.5)
          .fromTo("[data-skip]", { opacity: 0 }, { opacity: 1, duration: 0.4 }, 1.2)
          .fromTo("[data-hint]", { opacity: 0 }, { opacity: 1, duration: 0.5 }, 1.9)
          .call(() => { if (pending) openNow(); }, [], 1.3);

        gsap.to("[data-orbit]", { rotation: 360, svgOrigin: "100 100", duration: 40, repeat: -1, ease: "none" });
        gsap.to("[data-chevron]", { y: 7, duration: 0.7, repeat: -1, yoyo: true, ease: "sine.inOut" });

        const finish = () => {
          html.classList.remove("pp-intro-active");
          html.classList.add("pp-intro-done");
          try { sessionStorage.setItem("pp_intro", "1"); } catch { /* storage unavailable */ }
          listeners.forEach(([t, e, fn, o]) => t.removeEventListener(e, fn, o));
          window.scrollTo(0, 0);
          setActive(false); setReady(true); setGone(true);
        };

        const open = gsap.timeline({ paused: true, onComplete: finish, defaults: { ease: "power3.inOut" } });
        open
          .to("[data-hint],[data-tagline],[data-orbit],[data-skip],[data-glow]", { opacity: 0, duration: 0.3, ease: "power1.out" }, 0)
          .to("[data-logo]", { scale: 1.5, opacity: 0, duration: 0.85, ease: "power2.in" }, 0.1)
          .add(() => setReady(true), 0.35) // the landing page's own animations start as the doors part
          .to("[data-door='l']", { xPercent: -100, duration: 0.95 }, 0.3)
          .to("[data-door='r']", { xPercent: 100, duration: 0.95 }, 0.3);

        function openNow(fast = false) {
          if (opened) return;
          if (!fast && entrance.time() < 1.2) { pending = true; return; } // let the logo land first
          opened = true; clearTimeout(timer);
          if (fast) { entrance.progress(1); open.timeScale(2.2); }
          open.play();
        }

        if (mode !== "scroll") entrance.call(() => { timer = setTimeout(() => openNow(), autoOpenMs); }, [], 1.9);
        if (mode !== "timed") {
          let startY = 0;
          on(window, "wheel", (e) => { if (Math.abs((e as WheelEvent).deltaY) > 8) openNow(); }, { passive: true });
          on(window, "touchstart", (e) => { startY = (e as TouchEvent).touches[0]?.clientY ?? 0; }, { passive: true });
          on(window, "touchmove", (e) => { if (Math.abs(startY - ((e as TouchEvent).touches[0]?.clientY ?? startY)) > 18) openNow(); }, { passive: true });
          on(window, "keydown", (e) => { if (["ArrowDown", "PageDown", " ", "Enter"].includes((e as KeyboardEvent).key)) openNow(); });
          on(root, "click", () => openNow());
        }
        on(root.querySelector("[data-skip]")!, "click", (e) => { e.stopPropagation(); openNow(true); });
        on(window, "keydown", (e) => { if ((e as KeyboardEvent).key === "Escape") openNow(true); });
      }, root);

      cleanup = () => { clearTimeout(timer); listeners.forEach(([t, e, fn, o]) => t.removeEventListener(e, fn, o)); ctx.revert(); };
    })();

    return () => { cancelled = true; cleanup(); };
  }, [mode, autoOpenMs]);

  return (
    <IntroContext.Provider value={ready}>
      {!gone && (
        <div id="pp-intro" ref={rootRef} role="region" aria-label="Welcome to Padi Pad" className="fixed inset-0 z-[60] overflow-hidden" style={{ touchAction: "none" }}>
          <div data-door="l" className="absolute inset-y-0 left-0 w-1/2 border-r border-gold/30 bg-ink" />
          <div data-door="r" className="absolute inset-y-0 right-0 w-1/2 border-l border-gold/30 bg-ink" />
          <div data-glow data-intro-anim className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(circle at 50% 46%, rgba(228,163,47,.22), transparent 55%)" }} />
          <div className="intro-stage relative flex h-full flex-col items-center justify-center px-6">
            <div data-logo className="flex flex-col items-center">
              <svg viewBox="0 0 200 200" role="img" aria-label="Padi Pad logo" className="intro-mark overflow-visible">
                <g data-orbit data-intro-anim><circle cx="100" cy="100" r="94" fill="none" stroke="#E4A32F" strokeWidth="1.5" strokeDasharray="1 9" strokeLinecap="round" /></g>
                <circle data-ring data-intro-anim cx="100" cy="100" r="78" fill="none" stroke="#E87835" strokeWidth="2.5" strokeLinecap="round" />
                <g transform="translate(40 40) scale(1.2)">
                  <circle data-disc data-intro-anim cx="50" cy="50" r="50" fill={LOGO.gold} />
                  <g fill={LOGO.cream}>
                    {LOGO.pages.map((d, i) => <path key={i} data-page data-intro-anim d={d} />)}
                    <path data-body data-intro-anim d={LOGO.body} />
                  </g>
                </g>
              </svg>
              <p aria-hidden className="intro-word font-serif font-bold tracking-tight text-ivory">
                {"Padi Pad".split("").map((c, i) => <span key={i} data-letter data-intro-anim className="inline-block">{c === " " ? "\u00A0" : c}</span>)}
              </p>
            </div>
            <p data-tagline data-intro-anim className="intro-tag text-center text-ivory/75">Where African stories find friends.</p>
            {mode !== "timed" && (
              <div data-hint data-intro-anim className="intro-hint flex flex-col items-center gap-1 text-sm font-semibold text-gold">
                <span>Scroll or tap to enter</span>
                <svg data-chevron width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 9l6 6 6-6" /></svg>
              </div>
            )}
          </div>
          <button data-skip data-intro-anim type="button" aria-label="Skip intro" className="absolute right-4 top-4 min-h-[44px] rounded-full border border-ivory/40 px-5 text-sm font-semibold text-ivory transition hover:bg-ivory/10">Skip</button>
        </div>
      )}
      <div inert={active || undefined}>{children}</div>
    </IntroContext.Provider>
  );
}
