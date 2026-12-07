import { ArrowDown, ArrowRight, ShoppingCart, Truck } from "lucide-react";
import { motion } from "motion/react";
import { facilityName, medicineName } from "../lib/data-source";
import type { Forecast } from "../lib/forecast";
import {
  RISK_STYLE,
  coverAfterOrder,
  coverLabel,
  fmtUsage,
  orderByLabel,
  reasonFor,
  rowKey,
  type RowState,
} from "./format";
import { EASE } from "./motion";

export interface TransferTarget {
  units: number;
  facility: string;
  km: string;
}

const STATE_CHIP: Record<RowState, string> = {
  New: "border-paper-ink/25 bg-white text-paper-ink",
  Acknowledged: "border-amber-700/40 bg-amber-500/10 text-amber-700",
  Ordered: "border-green-deep/40 bg-green-deep text-white",
};

/**
 * One board row — the same component in the hero panel and the live
 * board: same chips, same sorting, same reason, same actions.
 * Numbers are right-aligned with tabular-nums; dates/countdowns/IDs
 * are mono (data only). Rows are hoverable surfaces inside one
 * elevated board card — no row numbers, no flat wireframe boxes.
 */
export default function BoardRow({
  f,
  state,
  onCycleState,
  onAction,
  transfer,
  asOf,
}: {
  f: Forecast;
  state: RowState;
  onCycleState: (key: string) => void;
  onAction: (key: string, kind: "order" | "transfer") => void;
  transfer?: TransferTarget | null;
  asOf: Date;
}) {
  const style = RISK_STYLE[f.risk];
  const tier1 = f.risk === "out" || f.risk === "critical";
  const coverPct = Math.min(100, (f.daysOfCover / 30) * 100);
  const key = rowKey(f);
  const cover = coverAfterOrder(f);
  const coverText = Number.isFinite(cover) ? (cover % 1 === 0 ? `${cover}` : cover.toFixed(1)) : "—";

  // The recommendation line shows only where action is due (risk !== ok).
  // A healthy row's routine top-up (e.g. 3 units of rabies vaccine) is
  // forecast data, but printing it on the row would put an order prompt
  // on a row that needs no action — and it would disagree with the
  // buy-now list, which is defined the same way (reorderQty > 0, risk != ok).
  const recommendation = transfer
    ? `Request transfer — ${transfer.units} surplus units at ${transfer.facility}, ${transfer.km} away`
    : f.reorderQty > 0 && f.risk !== "ok"
      ? `Order ${f.reorderQty} units — ${coverText} days of cover at ${fmtUsage(f.effectiveDailyUsage)}/day — ${orderByLabel(f, asOf)}`
      : null;

  return (
    <article className="border-b border-paper-ink/10 bg-white transition-colors last:border-b-0 hover:bg-green-deep/[0.03]">
      <div className="p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h4 className="text-[15px] font-semibold">
              {medicineName(f.item.medicineId)}
              <span className="font-normal text-paper-muted"> — {facilityName(f.item.facilityId)}</span>
            </h4>
            <p className="mt-0.5 text-[13px] leading-relaxed text-paper-muted">{reasonFor(f)}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${style.chip}`}
            >
              <span aria-hidden="true" className={`inline-block h-1.5 w-1.5 rounded-full ${style.dot}`} />
              {style.label}
            </span>
            <button
              type="button"
              onClick={() => onCycleState(key)}
              title="Demo status — tap to change"
              aria-label={`Status for ${medicineName(f.item.medicineId)} at ${facilityName(f.item.facilityId)}: ${state}. Tap to change.`}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-deep ${STATE_CHIP[state]}`}
            >
              {state}
            </button>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3">
          <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-paper-ink/10">
            {/* The cover bar grows to its computed width as the row
                scrolls into view — the board feels alive, and the
                width is always the forecast number. Under reduced
                motion it renders at full width immediately. */}
            <motion.div
              className={`h-full rounded-full ${style.bar}`}
              initial={{ width: 0 }}
              whileInView={{ width: `${Number.isFinite(coverPct) ? coverPct : 100}%` }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, delay: 0.15, ease: EASE }}
            />
          </div>
          <span className="shrink-0 font-mono text-xs font-semibold whitespace-nowrap text-paper-ink tabular-nums">
            {coverLabel(f)}
          </span>
        </div>

        {recommendation && (
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-paper-ink/10 pt-3">
            <p className="flex min-w-0 items-center gap-1.5 text-[13px] font-semibold text-green-deep">
              {transfer ? (
                <Truck className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <ShoppingCart className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span className="min-w-0">{recommendation}</span>
            </p>
            {tier1 && (
              <button
                type="button"
                onClick={() => onAction(key, transfer ? "transfer" : "order")}
                className="btn btn-primary ml-auto shrink-0 px-3.5 py-2 text-[13px]"
              >
                {transfer ? "Request transfer" : `Order ${f.reorderQty} units`}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
            <a
              href="#agents"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-paper-muted underline-offset-2 hover:text-green-deep hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-deep"
            >
              Agent plan <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        )}
      </div>
    </article>
  );
}
