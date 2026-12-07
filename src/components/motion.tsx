import { useEffect, useRef, useState } from "react";
import {
  animate,
  motion,
  useInView,
  useReducedMotion,
  type Variants,
} from "motion/react";

/**
 * MedSupply Intel — shared motion tokens (polish pass, 8 Dec 2026).
 *
 * ONE ease, ONE duration family, everywhere: smooth ease-in-out,
 * 0.5–0.8s, no bounce, no spin, no gimmicks. Motion is the house
 * style (kinetic type, cursor guides the eye, smooth ease-in-out),
 * adapted to this product's green palette — never purple.
 *
 * Reduced motion: <MotionConfig reducedMotion="user"> in App.tsx makes
 * every motion component below jump straight to its final state, and
 * CountUp renders the final value immediately. CSS-driven motion
 * (aurora orbs, CTA glow, scroll cue) is killed in the
 * prefers-reduced-motion block in index.css.
 */
export const EASE: [number, number, number, number] = [0.65, 0, 0.35, 1];
export const REVEAL_DURATION = 0.7;

/** Scroll reveal — fades up once, 24px travel, 0.7s ease-in-out.
    One motion moment per section; never everything at once. */
export function Reveal({
  children,
  delay = 0,
  y = 24,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: REVEAL_DURATION, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** Stagger group — children rise one after another, 0.08s apart.
    Use on card grids (pains, steps, agent cards, expiry/buy-now). */
export const staggerParent: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

export const staggerChild: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: EASE } },
};

/** Hero entrance item — a short rise with a fade, staggered by its
    parent's staggerChildren. */
export const heroItem: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: EASE } },
};

/** Hero left column — a pure stagger parent: it moves nothing itself,
    it only times its children (badges → headline → sub → CTAs →
    trust lines), one after another. */
export const heroColumn: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.06 } },
};

/** Hero headline — fades up and staggers its three lines, so the
    kinetic mask reveal reads line by line. */
export const heroHeadline: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: EASE, staggerChildren: 0.09, delayChildren: 0.02 },
  },
};

/** Headline line — kinetic type: the line rises out of a mask
    (overflow-hidden wrapper), one line after another. The wrapper
    carries pb/-mb compensation so descenders (e.g. the "p" in
    "spare") are never clipped by the mask. */
export const heroLine: Variants = {
  hidden: { y: "112%" },
  show: { y: "0%", transition: { duration: 0.8, ease: EASE } },
};

/** Honest count-up: animates 0 → the exact computed value when the
    strip scrolls into view. The number shown is always the computed
    forecast number — the animation only changes how it arrives. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setDisplay(value);
      return;
    }
    const controls = animate(0, value, {
      duration: 1.1,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, value, reduce]);

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
}
