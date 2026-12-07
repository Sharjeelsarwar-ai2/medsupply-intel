import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Cross } from "lucide-react";
import { EASE } from "./motion";
import {
  INTRO_ROLL_MS,
  INTRO_SETTLE_MS,
  INTRO_TOTAL_MS,
  shouldShowIntro,
} from "../lib/intro";

/**
 * MedSupply Intel — animated intro (8 Dec 2026, Sharjeel's ask: "a
 * rolling pill or medsupply logo rolls and then splits in half and the
 * app opens").
 *
 * Three beats, ~1.45s total, one shared ease (EASE, no bounce/spin
 * gimmicks beyond the roll itself):
 *   1. ROLL — a two-tone capsule pill (deep green #276a18 / parrot
 *      #4a9624, the brand's own Cross mark straddling the seam) rolls
 *      in from the left, rotating as it travels, and settles centre.
 *   2. SETTLE — the pill lands, a soft ground shadow and the
 *      MEDSUPPLY INTEL wordmark fade in.
 *   3. SPLIT — the two halves slide apart left/right and fade, and
 *      the overlay lifts with them to reveal the app underneath.
 *
 * The app runs UNDERNEATH the whole time: dataset load, openFDA fetch
 * and first paint are never delayed — this overlay is purely visual
 * and unmounts after the split. It plays once per page load only.
 *
 * Skip: click/tap anywhere, Escape, Enter, or the Skip button.
 * Reduced motion: NO intro at all — the component renders nothing.
 * After the split the overlay unmounts, so no element can block the
 * "Run the agent crew" button or anything else.
 */
type Phase = "roll" | "settle" | "split" | "gone";

export default function Intro() {
  const reduce = useReducedMotion();
  const show = shouldShowIntro(reduce ?? false);
  const [phase, setPhase] = useState<Phase>("roll");
  const timers = useRef<number[]>([]);

  // Roll start: the pill's centre begins 60px inside the left edge —
  // mostly visible from the very first frame, then rolls to the
  // centre. (First version started it a full viewport away: with the
  // shared ease-in-out it spent ~60% of the roll off-screen and only
  // rushed in at the end, so the roll did not read. The travel is now
  // short enough to be seen the whole way.) Rotation is roughly one
  // turn per pill-circumference travelled, whole turns only, so the
  // pill always lands upright.
  const [rollStart] = useState(() => {
    const fallback = { x: -660, rotate: -1080 };
    if (typeof window === "undefined") return fallback;
    const distance = window.innerWidth / 2 - 60;
    const turns = Math.max(1, Math.round(distance / 226));
    return { x: -distance, rotate: -360 * turns };
  });

  const skip = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    setPhase("gone");
  }, []);

  // Phase machine: roll → settle → split → gone (unmount).
  useEffect(() => {
    if (!show) return;
    timers.current = [
      window.setTimeout(() => setPhase("settle"), INTRO_ROLL_MS),
      window.setTimeout(() => setPhase("split"), INTRO_ROLL_MS + INTRO_SETTLE_MS),
      window.setTimeout(() => setPhase("gone"), INTRO_TOTAL_MS),
    ];
    return () => timers.current.forEach((t) => window.clearTimeout(t));
  }, [show]);

  // Escape / Enter skips, anywhere on the page, while the intro is up.
  useEffect(() => {
    if (!show || phase === "gone") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") skip();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [show, phase, skip]);

  // Lock page scroll while the intro covers the screen; restore it
  // the moment the intro is gone (or the component unmounts).
  useEffect(() => {
    if (!show || phase === "gone") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [show, phase]);

  if (!show || phase === "gone") return null;

  const splitting = phase === "split";
  const settled = phase !== "roll";

  return (
    <motion.div
      data-testid="intro-overlay"
      data-phase={phase}
      role="dialog"
      aria-label="MedSupply Intel intro — tap anywhere to skip"
      onClick={skip}
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-field-hero"
      initial={{ opacity: 1 }}
      animate={{ opacity: splitting ? 0 : 1 }}
      transition={{ duration: 0.45, ease: EASE }}
    >
      {/* Soft green glows, same family as the hero field — the overlay
          is the hero's own ground, so the reveal is seamless. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-parrot/40 blur-3xl" />
        <div className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-green-deep/25 blur-3xl" />
      </div>

      <div className="relative flex flex-col items-center">
        {/* The rolling pill. The wrapper rotates; the halves split. */}
        <motion.div
          className="relative"
          initial={{ x: rollStart.x, rotate: rollStart.rotate }}
          animate={{ x: 0, rotate: 0 }}
          transition={{ duration: INTRO_ROLL_MS / 1000, ease: EASE }}
        >
          <div className="flex h-14 w-40 sm:h-[72px] sm:w-52">
            {/* Left half — deep green. The Cross is centred on the
                seam: this half shows its left side (clipped by
                overflow-hidden), so the mark itself splits too. */}
            <motion.div
              className="relative w-1/2 overflow-hidden rounded-l-full bg-green-deep"
              animate={splitting ? { x: "-50vw", opacity: 0 } : { x: 0, opacity: 1 }}
              transition={{ duration: 0.45, ease: EASE }}
            >
              <Cross
                className="absolute right-[-14px] top-1/2 h-7 w-7 -translate-y-1/2 text-white sm:right-[-16px] sm:h-8 sm:w-8"
                strokeWidth={2.75}
                aria-hidden="true"
              />
            </motion.div>
            {/* Right half — parrot green, the Cross's right side. */}
            <motion.div
              className="relative w-1/2 overflow-hidden rounded-r-full bg-parrot"
              animate={splitting ? { x: "50vw", opacity: 0 } : { x: 0, opacity: 1 }}
              transition={{ duration: 0.45, ease: EASE }}
            >
              <Cross
                className="absolute left-[-14px] top-1/2 h-7 w-7 -translate-y-1/2 text-white sm:left-[-16px] sm:h-8 sm:w-8"
                strokeWidth={2.75}
                aria-hidden="true"
              />
            </motion.div>
          </div>
        </motion.div>

        {/* Ground shadow — fades in as the pill lands, never during the roll. */}
        <motion.div
          aria-hidden="true"
          className="mt-4 h-3 w-3/4 rounded-[100%] bg-green-deep/30 blur-md"
          initial={{ opacity: 0, scaleX: 0.5 }}
          animate={{ opacity: settled ? 1 : 0, scaleX: settled ? 1 : 0.5 }}
          transition={{ duration: 0.4, ease: EASE }}
        />

        {/* Wordmark — appears only once the pill has settled. */}
        <motion.p
          className="mt-5 font-display text-lg font-extrabold tracking-[0.18em] text-green-deep sm:text-xl"
          initial={{ opacity: 0, y: 8 }}
          animate={settled ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
          transition={{ duration: 0.25, ease: EASE }}
        >
          MEDSUPPLY <span className="text-paper-ink">INTEL</span>
        </motion.p>
      </div>

      {/* Visible skip control — click/tap anywhere also skips, as do
          Escape and Enter. Focused on mount so keyboard users can
          skip with one Enter. */}
      <button
        type="button"
        autoFocus
        onClick={skip}
        className="absolute bottom-8 rounded-full border border-green-deep/25 bg-white/70 px-4 py-2 text-xs font-semibold text-green-deep backdrop-blur-sm transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-deep"
      >
        Skip intro
      </button>
    </motion.div>
  );
}
