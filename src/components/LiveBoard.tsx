import { useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { Package, ShoppingCart, Siren, Truck } from "lucide-react";
import { facilityName, medicineName } from "../lib/data-source";
import type { DataSource } from "../lib/data-source";
import type { Forecast } from "../lib/forecast";
import { distanceBetween } from "../lib/agents/logic";
import {
  coverAfterOrder,
  fmtUsage,
  orderByLabel,
  rowKey,
  type RowState,
} from "./format";
import BoardRow, { type TransferTarget } from "./BoardRow";
import { SectionHead } from "./ui";
import { Reveal, staggerChild, staggerParent } from "./motion";

/** A facility with several tier-1 drugs renders as one row with "+N more"
    instead of filling the board with red. (No facility in the current
    demo dataset has two tier-1 drugs, so this path is untriggered — the
    code is here so the rule holds when the data changes.) */
function GroupedTier1({
  rows,
  stateFor,
  cycleState,
  markState,
  transferFor,
  asOf,
}: {
  rows: Forecast[];
  stateFor: (key: string) => RowState;
  cycleState: (key: string) => void;
  markState: (key: string, state: RowState) => void;
  transferFor: (f: Forecast) => TransferTarget | null;
  asOf: Date;
}) {
  const [expanded, setExpanded] = useState(false);
  const [first, ...rest] = rows;
  return (
    <div>
      <BoardRow
        f={first}
        state={stateFor(rowKey(first))}
        onCycleState={cycleState}
        onAction={(key, kind) => markState(key, kind === "order" ? "Ordered" : "Acknowledged")}
        transfer={transferFor(first)}
        asOf={asOf}
      />
      {rest.length > 0 && (
        <>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            className="w-full border-b border-paper-ink/10 bg-paper-2 px-4 py-2.5 text-left text-xs font-semibold text-green-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-deep"
          >
            {expanded ? "Show less" : `+${rest.length} more at ${facilityName(first.item.facilityId)}`}
          </button>
          {expanded &&
            rest.map((f) => (
              <BoardRow
                key={rowKey(f)}
                f={f}
                state={stateFor(rowKey(f))}
                onCycleState={cycleState}
                onAction={(key, kind) => markState(key, kind === "order" ? "Ordered" : "Acknowledged")}
                transfer={transferFor(f)}
                asOf={asOf}
              />
            ))}
        </>
      )}
    </div>
  );
}

export default function LiveBoard({
  forecasts,
  expiring,
  toOrder,
  counts,
  asOf,
  stateFor,
  cycleState,
  markState,
  transferFor,
  dataSource,
}: {
  forecasts: Forecast[];
  expiring: Forecast[];
  toOrder: Forecast[];
  counts: { critical: number; actToday: number; healthy: number };
  asOf: Date;
  stateFor: (key: string) => RowState;
  cycleState: (key: string) => void;
  markState: (key: string, state: RowState) => void;
  transferFor: (f: Forecast) => TransferTarget | null;
  /** Where the board rows came from — Firestore when configured, else the built-in sample rows. */
  dataSource: DataSource;
}) {
  // Tier-1 rows grouped by facility (see GroupedTier1 above).
  const tier1ByFacility = new Map<string, Forecast[]>();
  for (const f of forecasts) {
    if (f.risk === "out" || f.risk === "critical") {
      const arr = tier1ByFacility.get(f.item.facilityId) ?? [];
      arr.push(f);
      tier1ByFacility.set(f.item.facilityId, arr);
    }
  }
  const renderedGroups = new Set<string>();
  const rows: ReactNode[] = [];
  forecasts.forEach((f) => {
    if (f.risk === "out" || f.risk === "critical") {
      const group = tier1ByFacility.get(f.item.facilityId) ?? [f];
      if (group.length > 1) {
        if (renderedGroups.has(f.item.facilityId)) return;
        renderedGroups.add(f.item.facilityId);
        rows.push(
          <GroupedTier1
            key={`group-${f.item.facilityId}`}
            rows={group}
            stateFor={stateFor}
            cycleState={cycleState}
            markState={markState}
            transferFor={transferFor}
            asOf={asOf}
          />,
        );
        return;
      }
    }
    rows.push(
      <BoardRow
        key={rowKey(f)}
        f={f}
        state={stateFor(rowKey(f))}
        onCycleState={cycleState}
        onAction={(key, kind) => markState(key, kind === "order" ? "Ordered" : "Acknowledged")}
        transfer={transferFor(f)}
        asOf={asOf}
      />,
    );
  });

  // Expiry watch: only batches the forecast says will NOT sell through
  // before expiry. Insulin at Lahore (7.5 days of cover, expires in 13)
  // sells through first, so it is not listed — see the footnote below.
  const wontSellThrough = expiring.filter((f) => f.daysOfCover > f.daysToExpiry);
  const soldThroughFirst = expiring.filter((f) => f.daysOfCover <= f.daysToExpiry);

  return (
    <section id="live-board" aria-label="Live board" className="scroll-mt-24 border-t border-paper-ink/10 bg-paper">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <SectionHead
          title={
            <>
              The district, <span className="text-green-deep">right now.</span>
            </>
          }
          sub="Every row below is computed from the forecast — nothing hardcoded. Sorted worst first, so the medicine that runs out first is always on top. Demo date: Mon 7 Dec 2026."
        />

        {/* Counts bar — proof of restraint: red is only for tier 1.
            Dot-led counts in sans; red text sits on paper (5.24:1). */}
        <Reveal delay={0.05} className="mt-12">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-semibold">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-red-deep" />
            <span className="text-red-deep tabular-nums">{counts.critical} critical</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-amber-700" />
            <span className="tabular-nums">{counts.actToday} act today</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-green-deep" />
            <span className="tabular-nums">{counts.healthy} healthy</span>
          </span>
          <span className="text-paper-muted">— {forecasts.length} rows · worst first</span>
          <span className="text-[11px] font-semibold tracking-wide text-paper-muted">
            {dataSource === "firestore" ? "Stored in Firestore · sample rows" : "Built-in sample rows"}
          </span>
          <span className="ml-auto text-[11px] font-semibold tracking-wide text-paper-muted">
            DEMO — SAMPLE DATA
          </span>
          </div>
        </Reveal>

        {/* Shortage alerts — worst first, one elevated card. */}
        <Reveal className="mt-8">
          <h3 className="flex items-center gap-2.5 text-lg font-semibold">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-deep/10 text-red-deep">
              <Siren className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            Shortage alerts
            <span className="rounded-full bg-paper-ink/8 px-2.5 py-0.5 text-xs font-semibold text-paper-muted tabular-nums">
              {forecasts.length}
            </span>
          </h3>
          <div className="surface mt-4 overflow-hidden">{rows}</div>
        </Reveal>

        {/* Expiry watch + purchase list — the two panels rise together. */}
        <motion.div
          className="mt-8 grid gap-6 md:grid-cols-2"
          variants={staggerParent}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-80px" }}
        >
          <motion.section
            variants={staggerChild}
            id="expiry"
            aria-label="Expiry watch"
            className="surface scroll-mt-24 p-6"
          >
            <h3 className="flex items-center gap-2.5 text-lg font-semibold">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-700">
                <Package className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              Expiry watch
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-paper-muted">
              Only batches the forecast says won&apos;t sell through before expiry.
            </p>
            <ul className="mt-4 divide-y divide-paper-ink/10 border-t border-paper-ink/10">
              {wontSellThrough.map((f) => {
                const remaining = Math.max(
                  0,
                  Math.round(f.item.stock - f.effectiveDailyUsage * f.daysToExpiry),
                );
                // Distance to the nearest shortage (Gojra PHC), computed
                // from the seed coordinates — same number as the board.
                const km = distanceBetween(f.item.facilityId, "gojra-phc");
                return (
                  <li key={rowKey(f)} className="py-4 first:pt-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold">
                        {medicineName(f.item.medicineId)}
                        <span className="font-normal text-paper-muted"> — {facilityName(f.item.facilityId)}</span>
                      </p>
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-amber-700/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-amber-700">
                        <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-amber-700" />
                        EXPIRES IN {f.daysToExpiry} DAYS
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-paper-muted tabular-nums">
                      Batch {f.item.batch} · ~{remaining} units will remain
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                      <button
                        type="button"
                        onClick={() => markState(rowKey(f), "Acknowledged")}
                        className="btn btn-primary px-3.5 py-2 text-[13px]"
                      >
                        <Truck className="h-4 w-4" aria-hidden="true" /> Transfer
                      </button>
                      <p className="text-[13px] text-paper-muted">
                        {f.surplusUnits} surplus · nearest shortage Gojra PHC
                        {km !== null ? `, ≈${Math.round(km)} km` : ""} · do not reorder here
                      </p>
                    </div>
                  </li>
                );
              })}
              {wontSellThrough.length === 0 && (
                <li className="py-4 text-sm text-paper-muted">No batches at risk of expiring unsold.</li>
              )}
            </ul>
            {soldThroughFirst.length > 0 && (
              <p className="mt-4 border-t border-paper-ink/10 pt-4 text-[13px] leading-relaxed text-paper-muted">
                {soldThroughFirst.map((f) => (
                  <span key={rowKey(f)}>
                    {medicineName(f.item.medicineId)} at {facilityName(f.item.facilityId)} expires in{" "}
                    {f.daysToExpiry} days but sells through in{" "}
                    {f.daysOfCover % 1 === 0 ? f.daysOfCover : f.daysOfCover.toFixed(1)} — no action needed.
                  </span>
                ))}
              </p>
            )}
          </motion.section>

          <motion.section
            variants={staggerChild}
            id="buy-now"
            aria-label="Purchase recommendations"
            className="surface scroll-mt-24 p-6"
          >
            <h3 className="flex items-center gap-2.5 text-lg font-semibold">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-green-deep/10 text-green-deep">
                <ShoppingCart className="h-[18px] w-[18px]" aria-hidden="true" />
              </span>
              Buy now — what no transfer can fix
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-paper-muted">
              Verbs and reasons on the row — the maths is the trust signal. No supplier is named; none is on record.
            </p>
            <ul className="mt-4 divide-y divide-paper-ink/10 border-t border-paper-ink/10">
              {toOrder.map((f) => {
                const cover = coverAfterOrder(f);
                const coverText = Number.isFinite(cover) ? (cover % 1 === 0 ? `${cover}` : cover.toFixed(1)) : "—";
                const due = orderByLabel(f, asOf);
                return (
                  <li key={rowKey(f)} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-3.5">
                    <p className="text-sm">
                      <span className="font-semibold">
                        Order {f.reorderQty} {medicineName(f.item.medicineId)}
                      </span>
                      <span className="text-paper-muted">
                        {" "}
                        — covers {coverText} days at {fmtUsage(f.effectiveDailyUsage)}/day
                      </span>
                    </p>
                    <span
                      className={`font-mono text-xs font-semibold whitespace-nowrap tabular-nums ${
                        due === "Order now" ? "text-red-deep" : "text-paper-ink"
                      }`}
                    >
                      {due}
                    </span>
                  </li>
                );
              })}
              {toOrder.length === 0 && (
                <li className="py-3.5 text-sm text-paper-muted">Nothing to order right now.</li>
              )}
            </ul>
          </motion.section>
        </motion.div>
      </div>
    </section>
  );
}
