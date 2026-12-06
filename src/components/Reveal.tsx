"use client";
import { m } from "framer-motion";
import { useIntroReady } from "@/components/IntroGate";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Single element rising into view once. */
export function Reveal({ children, delay = 0, className = "", gate = false }: { children: React.ReactNode; delay?: number; className?: string; gate?: boolean }) {
  const ready = useIntroReady();
  // Above-the-fold content ("gate") plays only after the intro opens; everything else plays on scroll.
  if (gate) {
    return (
      <m.div className={className} initial={{ opacity: 0, y: 18 }} animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }} transition={{ duration: 0.6, delay: ready ? delay + 0.15 : 0, ease: EASE }}>
        {children}
      </m.div>
    );
  }
  return (
    <m.div className={className} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.55, delay, ease: EASE }}>
      {children}
    </m.div>
  );
}

const container = { hidden: {}, show: { transition: { staggerChildren: 0.12 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE } } };

/** Children (StaggerItem) arrive one after another, like guests being welcomed in. */
export function Stagger({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <m.div className={className} variants={container} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-60px" }}>
      {children}
    </m.div>
  );
}
export function StaggerItem({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <m.div className={className} variants={item}>{children}</m.div>;
}
