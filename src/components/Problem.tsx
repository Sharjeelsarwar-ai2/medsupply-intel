import { ArrowDown, ArrowRight, EyeOff, MapPin, PackageX, TimerOff, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import { facilityName, medicineName } from "../lib/data-source";
import type { Forecast } from "../lib/forecast";
import { distanceBetween } from "../lib/agents/logic";
import { coverLabel, fmtDays } from "./format";
import { SectionHead } from "./ui";
import { staggerChild, staggerParent } from "./motion";

const PAINS: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: TimerOff,
    title: "Found too late",
    body: "A stockout is discovered when a patient is turned away — after the shelf is already empty.",
  },
  {
    icon: PackageX,
    title: "Surplus wasted",
    body: "Good stock expires unused in a store room one district away, while another clinic runs dry.",
  },
  {
    icon: EyeOff,
    title: "No whole-district view",
    body: "Each facility sees only its own shelf. Nobody sees the district's stock as one picture.",
  },
];

export default function Problem({
  scenario,
}: {
  scenario: { shortage: Forecast; surplus: Forecast } | null;
}) {
  // Distance between the two scenario facilities, computed from the
  // seed coordinates (straight-line) — one number everywhere on the page.
  const km = scenario
    ? distanceBetween(scenario.shortage.item.facilityId, scenario.surplus.item.facilityId)
    : null;
  return (
    <section
      id="problem"
      aria-label="The problem"
      className="scroll-mt-24 border-t border-paper-ink/10 bg-field-mint text-paper-ink"
    >
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <SectionHead
          title={
            <>
              A stockout is discovered when the shelf is{" "}
              <span className="text-green-deep">already empty.</span>
            </>
          }
          sub="Essential medicines run out in small clinics every season — not because the country has none, but because nobody sees where the spare stock sits before it is too late."
        />

        {/* The brief's scenario, told with real rows from the forecast —
            one elevated bento card, shortage and surplus as two panels. */}
        {scenario ? (
          <div className="mt-12">
            <div className="surface overflow-hidden">
              <div className="grid md:grid-cols-[1fr_auto_1fr] md:items-stretch">
                {/* Shortage side */}
                <div className="p-6 sm:p-8">
                  <span className="inline-flex rounded-full bg-red-deep px-3 py-1 text-xs font-semibold text-white">
                    SHORTAGE
                  </span>
                  <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight">
                    {facilityName(scenario.shortage.item.facilityId)}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-paper-ink/55">Primary Health Centre · Toba Tek Singh</p>
                  <dl className="mt-6 space-y-3 text-sm">
                    <div className="flex justify-between gap-4 border-b border-paper-ink/10 pb-3">
                      <dt className="text-paper-ink/55">Medicine</dt>
                      <dd className="text-right font-semibold">{medicineName(scenario.shortage.item.medicineId)}</dd>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-paper-ink/10 pb-3">
                      <dt className="text-paper-ink/55">Stock on hand</dt>
                      <dd className="text-right font-semibold tabular-nums">{scenario.shortage.item.stock} units</dd>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-paper-ink/10 pb-3">
                      <dt className="text-paper-ink/55">Usage in surge</dt>
                      <dd className="text-right font-semibold tabular-nums">
                        {scenario.shortage.effectiveDailyUsage % 1 === 0
                          ? scenario.shortage.effectiveDailyUsage
                          : scenario.shortage.effectiveDailyUsage.toFixed(1)}
                        /day · surge ×{scenario.shortage.item.surgeFactor}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-paper-ink/55">Runs out</dt>
                      <dd className="text-right font-mono text-sm font-semibold text-red-deep">
                        {coverLabel(scenario.shortage)}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Connector — the match, floating between the two panels. */}
                <div className="flex flex-row items-center justify-center gap-2 bg-green-deep/[0.04] px-6 py-5 md:flex-col md:py-0">
                  <span className="hidden h-10 w-px bg-paper-ink/20 md:block" aria-hidden="true" />
                  <span className="icon-tile-solid flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white">
                    <ArrowDown className="h-5 w-5 md:hidden" aria-hidden="true" />
                    <ArrowRight className="hidden h-5 w-5 md:block" aria-hidden="true" />
                  </span>
                  <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[11px] font-semibold whitespace-nowrap shadow-sm ring-1 ring-paper-ink/10">
                    <MapPin className="h-3.5 w-3.5 text-green-deep" aria-hidden="true" />{" "}
                    {km !== null ? `≈ ${Math.round(km)} km apart` : "km apart"}
                  </span>
                  <span className="hidden h-10 w-px bg-paper-ink/20 md:block" aria-hidden="true" />
                </div>

                {/* Surplus side */}
                <div className="p-6 sm:p-8">
                  <span className="inline-flex rounded-full bg-green-deep px-3 py-1 text-xs font-semibold text-white">
                    SURPLUS
                  </span>
                  <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight">
                    {facilityName(scenario.surplus.item.facilityId)}
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-paper-ink/55">District HQ Hospital · Faisalabad</p>
                  <dl className="mt-6 space-y-3 text-sm">
                    <div className="flex justify-between gap-4 border-b border-paper-ink/10 pb-3">
                      <dt className="text-paper-ink/55">Medicine</dt>
                      <dd className="text-right font-semibold">{medicineName(scenario.surplus.item.medicineId)}</dd>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-paper-ink/10 pb-3">
                      <dt className="text-paper-ink/55">Stock on hand</dt>
                      <dd className="text-right font-semibold tabular-nums">{scenario.surplus.item.stock} units</dd>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-paper-ink/10 pb-3">
                      <dt className="text-paper-ink/55">Surplus units</dt>
                      <dd className="text-right font-semibold text-green-deep tabular-nums">
                        {scenario.surplus.surplusUnits} units
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-paper-ink/55">Batch expires</dt>
                      <dd className="text-right font-mono text-sm font-semibold text-amber-700">
                        in {scenario.surplus.daysToExpiry} days · use first
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
              {/* The one human line on the page — the single serif italic. */}
              <p className="border-t border-paper-ink/10 border-l-4 border-l-green-deep bg-green-deep/[0.06] px-6 py-5 font-serif text-base italic leading-relaxed text-paper-ink sm:px-8">
                Without a match, Gojra runs out in 4 days — and Faisalabad&apos;s stock expires
                on the shelf. The medicine exists. The connection doesn&apos;t.
              </p>
            </div>
            <p className="mt-3 text-xs text-paper-muted">
              {medicineName(scenario.shortage.item.medicineId)} — Gojra PHC, out in{" "}
              {fmtDays(scenario.shortage.daysOfCover)} · Faisalabad DHQ,{" "}
              {scenario.surplus.surplusUnits} surplus, expires in {scenario.surplus.daysToExpiry} days
            </p>
          </div>
        ) : null}

        {/* Three pain points, as icon-led cards — not numbered lines.
            They rise one after another as the section scrolls in. */}
        <motion.div
          className="mt-12 grid gap-4 md:grid-cols-3"
          variants={staggerParent}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-80px" }}
        >
          {PAINS.map((p) => (
            <motion.article key={p.title} variants={staggerChild} className="surface surface-hover p-6">
              <span className="icon-tile">
                <p.icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-semibold">{p.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-paper-muted">{p.body}</p>
            </motion.article>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
