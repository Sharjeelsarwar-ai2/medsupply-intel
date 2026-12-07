import { ArrowLeftRight, ArrowRight, CalendarClock, ClipboardCheck, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { distanceBetween } from "../lib/agents/logic";
import { SectionHead } from "./ui";
import { staggerChild, staggerParent } from "./motion";

const STEPS: {
  icon: LucideIcon;
  label: string;
  title: string;
  body: string;
  chip: string;
  visual: { kind: "bar" | "transfer" | "order"; drug: string; text: string; pct?: number };
}[] = [
  {
    icon: CalendarClock,
    label: "See the date",
    title: "Forecast",
    body: "Every stock row becomes a date. Days of cover is stock divided by daily usage, with the seasonal surge baked in.",
    chip: "days of cover = stock ÷ daily usage",
    visual: { kind: "bar", drug: "Paracetamol — Gojra", text: "4 days left", pct: 13 },
  },
  {
    icon: ArrowLeftRight,
    label: "Move the stock",
    title: "Match",
    body: "Surplus meets shortage. Distance, urgency and expiry decide the best transfer — nearest surplus first, earliest expiry first.",
    chip: "nearest surplus · earliest expiry first",
    visual: { kind: "transfer", drug: "Faisalabad DHQ → Gojra PHC", text: "—" }, // text computed in the component (transferText) from seed coordinates
  },
  {
    icon: ClipboardCheck,
    label: "Place the order",
    title: "Recommend",
    body: "One clear action per row — order this many units, or transfer from that facility — with the reason attached.",
    chip: "order it, or move it — with the why",
    visual: { kind: "order", drug: "Order 462 Amoxicillin", text: "21 days of cover" },
  },
];

export default function HowItWorks() {
  // Transfer visual: distance computed from the seed coordinates
  // (straight-line) — the same number the Matcher and the board show.
  const gfKm = distanceBetween("faisalabad-dhq", "gojra-phc");
  const transferText = gfKm !== null ? `≈${Math.round(gfKm)} km · 720 units` : "—";
  return (
    <section
      id="how-it-works"
      aria-label="How it works"
      className="scroll-mt-24 border-t border-paper-ink/10 bg-paper-2 text-paper-ink"
    >
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <SectionHead
          title={
            <>
              Three steps. <span className="text-green-deep">No guesswork.</span>
            </>
          }
          sub="No black box, no magic score. The same arithmetic a pharmacist could do on paper — done for every medicine, in every facility, at once."
        />

        {/* Three icon-led cards — the step is the structure, not a number.
            They rise one after another as the section scrolls in. */}
        <motion.div
          className="mt-12 grid gap-4 md:grid-cols-3"
          variants={staggerParent}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-80px" }}
        >
          {STEPS.map((s) => (
            <motion.article key={s.title} variants={staggerChild} className="surface surface-hover flex flex-col p-6">
              <span className="icon-tile">
                <s.icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-xl font-extrabold tracking-tight sm:text-2xl">
                {s.title}
              </h3>
              <p className="mt-0.5 text-xs font-semibold text-paper-muted">
                {s.label}
              </p>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-paper-ink/65 sm:text-base">{s.body}</p>
              <p className="mt-4 w-fit rounded-full bg-green-deep/8 px-3 py-1.5 text-xs font-semibold text-green-deep ring-1 ring-green-deep/25">
                {s.chip}
              </p>
              <div className="mt-4 rounded-xl bg-paper-2 p-4 ring-1 ring-paper-ink/5">
                {s.visual.kind === "bar" && (
                  <>
                    <p className="text-[13px] font-semibold">{s.visual.drug}</p>
                    <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-paper-ink/10">
                      <div className="h-full rounded-full bg-[#ff4438]" style={{ width: `${s.visual.pct}%` }} />
                    </div>
                    <p className="mt-2 font-mono text-xs font-semibold text-red-deep tabular-nums">{s.visual.text}</p>
                  </>
                )}
                {s.visual.kind === "transfer" && (
                  <>
                    <p className="flex items-center gap-2 text-[13px] font-semibold">
                      {s.visual.drug}
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-green-deep" aria-hidden="true" />
                    </p>
                    <p className="mt-2 font-mono text-xs font-semibold text-green-deep tabular-nums">
                      {transferText}
                    </p>
                  </>
                )}
                {s.visual.kind === "order" && (
                  <>
                    <p className="text-[13px] font-semibold">{s.visual.drug}</p>
                    <p className="mt-2 font-mono text-xs font-semibold text-green-deep tabular-nums">
                      {s.visual.text}
                    </p>
                  </>
                )}
              </div>
            </motion.article>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
