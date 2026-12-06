"use client";
import { m, useReducedMotion, useScroll, useSpring } from "framer-motion";

/** Thin gold-to-orange line across the top: your journey down the page. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });
  const reduce = useReducedMotion();
  if (reduce) return null;
  return <m.div aria-hidden style={{ scaleX }} className="pointer-events-none fixed left-0 top-0 z-50 h-1 w-full origin-left bg-gradient-to-r from-gold to-orange" />;
}
