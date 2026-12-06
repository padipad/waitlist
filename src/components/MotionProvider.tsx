"use client";
import { LazyMotion, MotionConfig, domAnimation } from "framer-motion";

/**
 * One place for motion rules:
 * - LazyMotion + domAnimation ships only the features we use (a fraction of full framer-motion).
 *   Components must use `m.*`, not `motion.*`.
 * - reducedMotion="user" turns movement off for visitors who ask their device for less motion.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <LazyMotion features={domAnimation}>{children}</LazyMotion>
    </MotionConfig>
  );
}
