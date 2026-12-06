"use client";
import { m } from "framer-motion";

const SPARKS = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2;
  return { x: Math.cos(a) * 54, y: Math.sin(a) * 54, c: i % 3 === 0 ? "#E87835" : i % 3 === 1 ? "#E4A32F" : "#477A55" };
});

/** Success moment: a ring draws, a tick follows, and gold sparks open outward. Decorative only. */
export function WelcomeBurst() {
  return (
    <div aria-hidden className="relative h-20 w-20 shrink-0">
      {SPARKS.map((s, i) => (
        <m.span key={i} className="absolute left-1/2 top-1/2 h-2 w-2 rounded-full" style={{ background: s.c, marginLeft: -4, marginTop: -4 }}
          initial={{ opacity: 0, x: 0, y: 0, scale: 0.4 }} animate={{ opacity: [0, 1, 0], x: s.x, y: s.y, scale: [0.4, 1, 0.6] }} transition={{ duration: 0.9, delay: 0.45, ease: "easeOut" }} />
      ))}
      <svg viewBox="0 0 80 80" className="absolute inset-0">
        <m.circle cx="40" cy="40" r="30" fill="none" stroke="#E4A32F" strokeWidth="5" strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} style={{ originX: "50%", originY: "50%", rotate: -90 }} transition={{ duration: 0.6, ease: "easeInOut" }} />
        <m.path d="M27 41 L36 50 L54 31" fill="none" stroke="#477A55" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.5, ease: "easeOut" }} />
      </svg>
    </div>
  );
}
