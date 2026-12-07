import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type Variants } from "motion/react";
import { ArrowDown, ArrowRight, ChevronDown, Cross, ShieldCheck } from "lucide-react";
import type { Forecast } from "../lib/forecast";
import BoardRow, { type TransferTarget } from "./BoardRow";
import type { RowState } from "./format";
import { CountUp, EASE, heroColumn, heroHeadline, heroItem, heroLine } from "./motion";

/** Hero entrance — one confident choreography, staggered, 0.5–0.8s
    ease-in-out: badges → headline lines (kinetic mask reveal) → sub →
    CTAs → trust lines → bento panel → proof strip → scroll cue.
    Under reduced motion the MotionConfig in App.tsx jumps everything
    straight to its final state. */
const heroGrid: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0 } },
};

const heroPanel: Variants = {
  hidden: { opacity: 0, y: 32, scale: 0.985 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.8, ease: EASE },
  },
};

export default function Hero({
  criticalCount,
  expiringCount,
  facilityCount,
  medicineCount,
  topCritical,
  toOrderCount,
  asOf,
  stateFor,
  cycleState,
  markState,
  transferFor,
}: {
  criticalCount: number;
  expiringCount: number;
  facilityCount: number;
  medicineCount: number;
  topCritical: Forecast[];
  toOrderCount: number;
  asOf: Date;
  stateFor: (key: string) => RowState;
  cycleState: (key: string) => void;
  markState: (key: string, state: RowState) => void;
  transferFor: (f: Forecast) => TransferTarget | null;
}) {
  // Gentle parallax: the background light moves slightly slower than
  // the content as the hero scrolls away. Off entirely under
  // reduced motion.
  const heroRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });
  const glowY = useTransform(scrollYProgress, [0, 1], [0, 110]);

  return (
    <section id="top" ref={heroRef} className="relative overflow-hidden bg-field-hero">
      {/* Living background: the slow glow plus three soft aurora orbs
          drifting on independent loops, all parallaxed with scroll.
          Decorative only — data stays on opaque white cards. */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden"
        style={reduceMotion ? undefined : { y: glowY }}
      >
        <div className="hero-glow" />
        <div className="aurora-orb aurora-a" />
        <div className="aurora-orb aurora-b" />
        <div className="aurora-orb aurora-c" />
      </motion.div>

      <div className="relative mx-auto max-w-6xl px-5 pt-14 pb-10 sm:px-8 sm:pt-20">
        <motion.div
          className="grid items-start gap-12 lg:grid-cols-12 lg:gap-10"
          variants={heroGrid}
          initial="hidden"
          animate="show"
        >
          {/* Copy — one big confident headline, one sub-line, two buttons */}
          <motion.div className="lg:col-span-7" variants={heroColumn}>
            <motion.div variants={heroItem} className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-green-deep px-3 py-1 text-xs font-semibold text-white">
                <Cross className="h-3.5 w-3.5" strokeWidth={2.75} aria-hidden="true" /> PromptWars × TCU — solo build
              </span>
              <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-paper-ink/70 ring-1 ring-paper-ink/10">
                DEMO DATA — NO REAL FACILITIES OR STOCK
              </span>
            </motion.div>

            <motion.h1
              variants={heroHeadline}
              className="mt-7 font-display text-[clamp(2.75rem,8.5vw,5.25rem)] leading-[0.92] font-extrabold tracking-[-0.04em] text-balance"
            >
              <span className="block overflow-hidden pb-[0.12em] -mb-[0.12em]">
                <motion.span variants={heroLine} className="block">
                  Which medicine
                </motion.span>
              </span>
              <span className="block overflow-hidden pb-[0.12em] -mb-[0.12em]">
                <motion.span variants={heroLine} className="block">
                  runs out first —
                </motion.span>
              </span>
              <span className="block overflow-hidden pb-[0.12em] -mb-[0.12em]">
                <motion.span variants={heroLine} className="block text-green-deep">
                  and where the spare stock is.
                </motion.span>
              </span>
            </motion.h1>

            <motion.p
              variants={heroItem}
              className="mt-5 max-w-xl text-base leading-relaxed text-paper-muted sm:text-lg"
            >
              Medicine-supply intelligence for last-mile clinics. Forecast shortages
              before they happen — and match surplus to shortage.
            </motion.p>

            <motion.div variants={heroItem} className="mt-8 flex flex-wrap items-center gap-3">
              <a href="#live-board" className="btn btn-primary group px-6 py-3.5 text-sm">
                See the live board{" "}
                <ArrowDown
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5"
                  aria-hidden="true"
                />
              </a>
              <a href="#how-it-works" className="btn btn-secondary group px-6 py-3.5 text-sm">
                How it works{" "}
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </a>
            </motion.div>

            <motion.p variants={heroItem} className="mt-6 text-xs text-paper-muted">
              Demo board — sample facilities, illustrative data.
            </motion.p>
            <motion.p
              variants={heroItem}
              className="mt-2 flex items-center gap-2 text-sm font-normal text-paper-muted"
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-green-deep" aria-hidden="true" />
              Deterministic forecast — days of cover = stock ÷ daily usage. No AI decides a number.
            </motion.p>
          </motion.div>

          {/* The live board itself, in the hero — a bento product surface:
              one elevated card with depth, same rows, same chips, same
              worst-first order as the board below. */}
          <motion.div className="relative lg:col-span-5" variants={heroPanel}>
            <div className="surface overflow-hidden">
              <div className="border-b border-paper-ink/10 px-5 pt-4 pb-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-sm font-semibold">
                    <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-full bg-red-deep" />
                    Next stockouts
                  </span>
                  <span className="rounded-full bg-paper-ink px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap text-paper">
                    DEMO — SAMPLE DATA
                  </span>
                </div>
                <p className="mt-2 text-[11px] text-paper-muted">
                  Updated 7 Dec 2026 · demo date · worst first
                </p>
              </div>

              <div>
                {topCritical.map((f) => (
                  <BoardRow
                    key={`${f.item.facilityId}-${f.item.medicineId}`}
                    f={f}
                    state={stateFor(`${f.item.facilityId}--${f.item.medicineId}`)}
                    onCycleState={cycleState}
                    onAction={(key, kind) => markState(key, kind === "order" ? "Ordered" : "Acknowledged")}
                    transfer={transferFor(f)}
                    asOf={asOf}
                  />
                ))}
              </div>

              <a
                href="#buy-now"
                className="group flex items-center justify-between bg-green-deep px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#1e5313] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green-deep"
              >
                <span>{toOrderCount} items to order — see the buy list</span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </a>
            </div>
          </motion.div>
        </motion.div>

        {/* Proof strip — a white elevated stat card (red text needs the
            white ground: red on the vivid hero field fails 4.5:1).
            Numbers count up to their exact computed values on view.
            It settles last, after the panel. */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.9, ease: EASE }}
          className="surface mt-14 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 px-6 py-4 text-[13px]"
        >
          <p>
            <span className="font-semibold text-red-deep tabular-nums">
              <CountUp value={criticalCount} /> critical
            </span>
            <span className="text-paper-muted"> · </span>
            <span className="font-semibold tabular-nums">
              <CountUp value={expiringCount} /> near expiry
            </span>
            <span className="text-paper-muted"> · </span>
            <span className="font-semibold tabular-nums">
              <CountUp value={facilityCount} /> facilities
            </span>
            <span className="text-paper-muted"> · </span>
            <span className="font-semibold tabular-nums">
              <CountUp value={medicineCount} /> medicines
            </span>
          </p>
          <p className="text-paper-muted">Demo data · Mon 7 Dec 2026</p>
        </motion.div>

        <p className="flex items-center justify-center gap-1.5 py-8 text-xs text-paper-muted">
          Scroll — worst first{" "}
          <ChevronDown className="scroll-cue h-3.5 w-3.5" aria-hidden="true" />
        </p>
      </div>
    </section>
  );
}
