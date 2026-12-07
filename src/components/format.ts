import type { Forecast, RiskLevel } from "../lib/forecast";

/** Demo workflow state for a board row. All rows start "New"; the state
    is set by the visitor in this demo session (tap the chip, or use a
    tier-1 action button) — it is not a claim about a real facility. */
export type RowState = "New" | "Acknowledged" | "Ordered";

export const NEXT_STATE: Record<RowState, RowState> = {
  New: "Acknowledged",
  Acknowledged: "Ordered",
  Ordered: "New",
};

export function rowKey(f: Forecast): string {
  return `${f.item.facilityId}--${f.item.medicineId}`;
}

export const RISK_STYLE: Record<RiskLevel, { label: string; chip: string; dot: string; bar: string }> = {
  // White text on bright red #ff4438 fails 4.5:1 (3.42:1), so every solid
  // red chip/card uses red-deep #c22a1e (5.76:1). #ff4438 is graphics only.
  // Chips are pills with a leading dot — colour + icon + text, never
  // colour alone. Chips sit on white surfaces (5.76:1 / 5.02:1 / 5.47:1).
  out: { label: "OUT OF STOCK", chip: "rounded-full bg-red-deep text-white", dot: "bg-white", bar: "bg-[#ff4438]" },
  critical: { label: "CRITICAL", chip: "rounded-full bg-[#ff4438]/10 text-red-deep ring-1 ring-[#ff4438]/35", dot: "bg-[#ff4438]", bar: "bg-[#ff4438]" },
  // Amber-500 fails 3:1 on paper for graphics — warning bar uses amber-700.
  warning: { label: "WARNING", chip: "rounded-full bg-amber-500/10 text-amber-700 ring-1 ring-amber-500/35", dot: "bg-amber-700", bar: "bg-amber-700" },
  watch: { label: "WATCH", chip: "rounded-full bg-teal-600/10 text-teal-700 ring-1 ring-teal-600/30", dot: "bg-teal-600", bar: "bg-teal-600" },
  ok: { label: "HEALTHY", chip: "rounded-full bg-green-deep/10 text-green-deep ring-1 ring-green-deep/30", dot: "bg-green-deep", bar: "bg-green-deep" },
};

export function fmtDays(d: number): string {
  if (!Number.isFinite(d)) return "—";
  if (d === 0) return "today";
  return `${d % 1 === 0 ? d : d.toFixed(1)} days`;
}

export function fmtDate(d: Date | null): string {
  if (!d) return "—";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function fmtWeekdayDate(d: Date | null): string {
  if (!d) return "—";
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

export function fmtUsage(u: number): string {
  return `${u % 1 === 0 ? u : u.toFixed(1)}`;
}

/** One-line cover label for an alert row — never wraps, never says "today left". */
export function coverLabel(f: Forecast): string {
  if (!Number.isFinite(f.daysOfCover)) return "No usage · no stockout";
  if (f.daysOfCover === 0) return `Out today · ${fmtDate(f.shortageDate)}`;
  return `${fmtDays(f.daysOfCover)} left · out ${fmtDate(f.shortageDate)}`;
}

/** Plain-language reason on the row, computed from the forecast only. */
export function reasonFor(f: Forecast): string {
  if (f.risk === "out") return "0 units on hand — out now";
  if (f.risk === "critical" || f.risk === "warning" || f.risk === "watch") {
    return `Burns ${fmtUsage(f.effectiveDailyUsage)}/day — ${fmtDays(f.daysOfCover)} left`;
  }
  if (f.expiry === "urgent" || f.expiry === "near") {
    return `Expires in ${f.daysToExpiry} days — use first`;
  }
  return `Steady — ${fmtDays(f.daysOfCover)} of cover`;
}

/** Days of cover once an order of reorderQty arrives: (stock + qty) / usage. */
export function coverAfterOrder(f: Forecast): number {
  if (!Number.isFinite(f.daysOfCover)) return Infinity;
  return (f.item.stock + f.reorderQty) / f.effectiveDailyUsage;
}

/** Last day to order and still make the shortage date, given lead time.
    Returns "Order now" when that day is already past (demo date). */
export function orderByLabel(f: Forecast, asOf: Date): string {
  if (!f.shortageDate) return "Order now";
  const DAY_MS = 24 * 60 * 60 * 1000;
  const orderBy = new Date(f.shortageDate.getTime() - f.item.leadTimeDays * DAY_MS);
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  if (day(orderBy) <= day(asOf)) return "Order now";
  return `by ${fmtWeekdayDate(orderBy)}`;
}
