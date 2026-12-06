"use client";
import { useRef } from "react";
import { m, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Stagger, StaggerItem } from "@/components/Reveal";

const STEPS = [
  ["Choose your place", "Reader, writer, or both. You pick how you want to enter."],
  ["Confirm it’s you", "A 6-digit code to your email. No password, no full account."],
  ["Be welcomed in", "You’re on the list. Add a few details if you like, whenever you like."],
  ["Bring your friends", "Every verified friend counts toward founding recognition."],
] as const;

/** The "initiation" path: a gold line draws down the page as you scroll through the four steps. */
export function PathSection() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
  const fill = useTransform(scrollYProgress, [0, 1], [0, 1]);
  return (
    <section id="path" className="mx-auto max-w-3xl px-4 py-16">
      <h2 className="text-center text-3xl font-bold sm:text-4xl">Your path in</h2>
      <p className="mx-auto mt-3 max-w-xl text-center text-lg text-muted">Four small steps. Each one brings you closer to the first chapter.</p>
      <div ref={ref} className="relative mt-12">
        <span aria-hidden className="absolute bottom-4 left-5 top-4 w-0.5 -translate-x-1/2 rounded bg-line" />
        <m.span aria-hidden className="absolute bottom-4 left-5 top-4 w-0.5 origin-top -translate-x-1/2 rounded bg-gradient-to-b from-gold to-orange" style={{ scaleY: reduce ? 1 : fill }} />
        <Stagger className="space-y-10">
          {STEPS.map(([t, d], i) => (
            <StaggerItem key={t} className="relative flex gap-5 pl-0">
              <span className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-gold bg-ivory font-serif text-lg font-bold">{i + 1}</span>
              <div className="pt-1"><h3 className="text-xl font-bold">{t}</h3><p className="mt-1 text-muted">{d}</p></div>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
