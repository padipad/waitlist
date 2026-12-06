"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";

// Native-speaker review recommended before launch (spelling, diacritics, tone).
const GREETINGS = [
  { text: "Welcome", lang: "English" },
  { text: "Nnọọ", lang: "Igbo" },
  { text: "Barka da zuwa", lang: "Hausa" },
  { text: "Ẹ káàbọ̀", lang: "Yorùbá" },
  { text: "Welcome, padi", lang: "Naijá" },
  { text: "Karibu", lang: "Kiswahili" },
] as const;

/** A greeting that cycles through languages. Screen readers just hear "Welcome". */
export function WelcomeGreeting({ className = "" }: { className?: string }) {
  const [i, setI] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((n) => (n + 1) % GREETINGS.length), 2600);
    return () => clearInterval(t);
  }, [reduce]);
  const g = GREETINGS[reduce ? 0 : i];
  return (
    <div className={`inline-flex min-h-[3.25rem] flex-col justify-center ${className}`}>
      <span className="sr-only">Welcome</span>
      <span aria-hidden className="relative block min-w-[10rem]">
        <AnimatePresence mode="wait" initial={false}>
          <m.span key={g.text} className="block font-serif text-2xl font-bold text-orange" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3 }}>
            {g.text}
          </m.span>
        </AnimatePresence>
        <span className="block text-xs font-semibold uppercase tracking-widest text-muted">{g.lang}</span>
      </span>
    </div>
  );
}
