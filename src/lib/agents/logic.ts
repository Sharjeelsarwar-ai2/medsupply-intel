// Agent logic — MedSupply Intel (PromptWars x TCU).
// Pure, deterministic TypeScript wrapping the forecast module
// (src/lib/forecast.ts). No LangChain, no network, no key needed.
// The LangChain TOOLS in tools.ts are thin wrappers around these
// functions; the AGENTS in crew.ts decide when to call them.
// No function here invents a number: every figure comes from the
// forecast or from facility coordinates in the loaded dataset
// (src/lib/data-source.ts — Firestore when configured, otherwise the
// built-in seed). No supplier is ever named — none is on record.
//
// Run: node --test src/lib/agents/agents.test.ts

import {
  getDataset,
  facilityName,
  medicineName,
} from "../data-source.ts";
import type { Facility } from "../../data/seed.ts";
import {
  forecastAll,
  forecastOne,
  type Forecast,
} from "../forecast.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// ID resolution — the LLM calls tools with names, not ids
// ---------------------------------------------------------------------------
// The agents are given human-readable names ("Amoxicillin 250mg at Toba
// Tek Singh DHQ Hospital") and must turn them into the seed ids
// ("amoxicillin", "toba-dhq"). Left to guess, the model invents plausible
// ids ("amoxicillin-250mg", "toba-tek-singh-dhq") that match nothing, so
// every tool returns { found: false } and the agent reports — wrongly —
// that nothing exists. These resolvers accept an id, a full name, a
// dose-suffixed form ("paracetamol-500mg"), initials ("ors"), or a unique
// name prefix, and return the canonical seed id (or null when nothing
// matches). The numbers still come from the forecast — this only fixes
// the addressing, never the maths.

const FORM_WORDS = new Set([
  "soluble",
  "injection",
  "tablets",
  "tablet",
  "inhaler",
  "iv",
  "vaccine",
  "suspension",
  "syrup",
  "drops",
  "capsule",
  "capsules",
]);

/** Lowercase, drop dose amounts and form words, drop punctuation. */
function normKey(s: string): string {
  return s
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/\b\d+\s*(mg|ml|g|iu)\b/g, " ")
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !FORM_WORDS.has(w))
    .join("");
}

function resolveId(
  input: string,
  items: { id: string; name: string }[],
): string | null {
  const raw = input.trim();
  if (!raw) return null;
  const lower = raw.toLowerCase();
  const exact = items.find((i) => i.id.toLowerCase() === lower);
  if (exact) return exact.id;
  const byName = items.find((i) => i.name.toLowerCase() === lower);
  if (byName) return byName.id;
  const key = normKey(raw);
  if (!key) return null;
  const byNorm = items.filter(
    (i) => normKey(i.id) === key || normKey(i.name) === key,
  );
  if (byNorm.length === 1) return byNorm[0].id;
  const initials = (s: string) =>
    s
      .split(/[^a-zA-Z]+/)
      .filter(Boolean)
      .map((w) => w[0].toLowerCase())
      .join("");
  const byInitials = items.filter((i) => initials(i.name) === key);
  if (byInitials.length === 1) return byInitials[0].id;
  if (key.length >= 4) {
    const byPrefix = items.filter((i) => normKey(i.name).startsWith(key));
    if (byPrefix.length === 1) return byPrefix[0].id;
  }
  return null;
}

/** Canonical facility id for an id, name, or guessed id — null if unknown. */
export function resolveFacilityId(input: string): string | null {
  return resolveId(input, getDataset().facilities);
}

/** Canonical medicine id for an id, name, or guessed id — null if unknown. */
export function resolveMedicineId(input: string): string | null {
  return resolveId(input, getDataset().medicines);
}

// ---------------------------------------------------------------------------
// Pure logic (testable without LangChain, without a key)
// ---------------------------------------------------------------------------

/** Straight-line distance in km between two facilities, from dataset lat/lon. */
export function haversineKm(a: Facility, b: Facility): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180;
  const la2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10;
}

/** Straight-line distance in km between two facilities by id.
    Null when either id is unknown. */
export function distanceBetween(aId: string, bId: string): number | null {
  const { facilities } = getDataset();
  const a = facilities.find((f) => f.id === aId);
  const b = facilities.find((f) => f.id === bId);
  if (!a || !b) return null;
  return haversineKm(a, b);
}

export interface ForecastSummary {
  facilityId: string;
  facilityName: string;
  medicineId: string;
  medicineName: string;
  stock: number;
  effectiveDailyUsage: number;
  daysOfCover: number;
  shortageDate: string | null;
  risk: Forecast["risk"];
  reorderQty: number;
  surplusUnits: number;
  daysToExpiry: number;
}

export function summarise(f: Forecast): ForecastSummary {
  return {
    facilityId: f.item.facilityId,
    facilityName: facilityName(f.item.facilityId),
    medicineId: f.item.medicineId,
    medicineName: medicineName(f.item.medicineId),
    stock: f.item.stock,
    effectiveDailyUsage: f.effectiveDailyUsage,
    daysOfCover: f.daysOfCover,
    shortageDate: f.shortageDate ? f.shortageDate.toISOString().slice(0, 10) : null,
    risk: f.risk,
    reorderQty: f.reorderQty,
    surplusUnits: f.surplusUnits,
    daysToExpiry: f.daysToExpiry,
  };
}

/** Days-of-cover / shortage date for one facility–drug. Null when the
    facility or drug is not in the demo dataset. */
export function forecastLookup(
  facilityId: string,
  medicineId: string,
  asOf: Date,
): ForecastSummary | null {
  const fid = resolveFacilityId(facilityId);
  const mid = resolveMedicineId(medicineId);
  if (!fid || !mid) return null;
  const item = getDataset().stock.find(
    (s) => s.facilityId === fid && s.medicineId === mid,
  );
  if (!item) return null;
  return summarise(forecastOne(item, asOf));
}

export interface SurplusRow {
  facilityId: string;
  facilityName: string;
  surplusUnits: number;
  stock: number;
  daysToExpiry: number;
  batch: string;
}

/** Facilities holding genuinely spare stock of a drug — stock above
    reorder point + 30 days of usage (the forecast's surplusUnits).
    A facility that needs its stock to stay safe is NOT surplus. */
export function searchSurplus(medicineId: string, asOf: Date): SurplusRow[] {
  const mid = resolveMedicineId(medicineId);
  if (!mid) return [];
  return forecastAll(
    getDataset().stock.filter((s) => s.medicineId === mid),
    asOf,
  )
    .filter((f) => f.surplusUnits > 0)
    .map((f) => ({
      facilityId: f.item.facilityId,
      facilityName: facilityName(f.item.facilityId),
      surplusUnits: f.surplusUnits,
      stock: f.item.stock,
      daysToExpiry: f.daysToExpiry,
      batch: f.item.batch,
    }));
}

export interface TransferOption {
  donorFacilityId: string;
  donorName: string;
  units: number;
  km: number;
  daysToExpiry: number;
  batch: string;
  reason: string;
}

export interface TransferPlan {
  shortageFacilityId: string;
  shortageFacilityName: string;
  medicineId: string;
  medicineName: string;
  daysOfCover: number;
  shortageDate: string | null;
  neededUnits: number;
  options: TransferOption[];
  totalUnits: number;
  covered: boolean;
}

/**
 * Rank transfer options for one shortage: nearest spare stock first,
 * then earliest expiry first. Units offered are the smaller of the
 * donor's spare stock and the units the shortage needs — never more
 * than the donor can spare, never more than the shortage needs.
 * Returns an empty options list (not an error) when no facility has
 * spare stock of that drug — that is a real finding, and the
 * Coordinator escalates those cases.
 */
export function rankTransfers(
  shortageFacilityId: string,
  medicineId: string,
  asOf: Date,
): TransferPlan | null {
  const fid = resolveFacilityId(shortageFacilityId);
  const mid = resolveMedicineId(medicineId);
  if (!fid || !mid) return null;
  const shortage = forecastLookup(fid, mid, asOf);
  if (!shortage) return null;
  const { facilities } = getDataset();
  const from = facilities.find((f) => f.id === fid);
  if (!from) return null;

  const options: TransferOption[] = searchSurplus(mid, asOf)
    .filter((s) => s.facilityId !== fid)
    .map((s) => {
      const donor = facilities.find((f) => f.id === s.facilityId)!;
      const units = Math.min(s.surplusUnits, shortage.reorderQty);
      return {
        donorFacilityId: s.facilityId,
        donorName: s.facilityName,
        units,
        km: haversineKm(from, donor),
        daysToExpiry: s.daysToExpiry,
        batch: s.batch,
        reason:
          `Nearest spare stock: ${units} units at ${s.facilityName}, ` +
          `≈${haversineKm(from, donor)} km away` +
          (s.daysToExpiry <= 45
            ? `, batch ${s.batch} expires in ${s.daysToExpiry} days — use first.`
            : "."),
      };
    })
    .sort((a, b) => a.km - b.km || a.daysToExpiry - b.daysToExpiry);

  const totalUnits = options.reduce((sum, o) => sum + o.units, 0);
  return {
    shortageFacilityId: fid,
    shortageFacilityName: shortage.facilityName,
    medicineId: mid,
    medicineName: shortage.medicineName,
    daysOfCover: shortage.daysOfCover,
    shortageDate: shortage.shortageDate,
    neededUnits: shortage.reorderQty,
    options,
    totalUnits,
    covered: totalUnits >= shortage.reorderQty && shortage.reorderQty > 0,
  };
}

export interface OrderDraft {
  facilityId: string;
  facilityName: string;
  medicineId: string;
  medicineName: string;
  quantity: number;
  coverDaysAfter: number;
  shortageDate: string | null;
  orderBy: string | null;
  orderByLabel: string;
  maths: string;
  supplier: null;
}

/**
 * Order draft from the forecast: quantity covers lead time + 14 days.
 * Deadline is the shortage date minus lead time; "Order now" when that
 * day is already past. Supplier is always null — none is on record,
 * and inventing one would be fiction.
 */
export function draftOrder(
  facilityId: string,
  medicineId: string,
  asOf: Date,
): OrderDraft | null {
  const fid = resolveFacilityId(facilityId);
  const mid = resolveMedicineId(medicineId);
  if (!fid || !mid) return null;
  const f = forecastLookup(fid, mid, asOf);
  if (!f) return null;
  const coverDaysAfter =
    f.effectiveDailyUsage === 0
      ? Infinity
      : (f.stock + f.reorderQty) / f.effectiveDailyUsage;
  const shortage = f.shortageDate ? new Date(f.shortageDate + "T00:00:00") : null;
  // Last day to order and still make the shortage date, given lead time.
  const leadDays =
    getDataset().stock.find((s) => s.facilityId === fid && s.medicineId === mid)
      ?.leadTimeDays ?? 0;
  const orderByDate = shortage
    ? new Date(shortage.getTime() - leadDays * DAY_MS)
    : null;
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const orderByLabel =
    !orderByDate || day(orderByDate) <= day(asOf)
      ? "Order now"
      : `by ${orderByDate.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}`;
  return {
    facilityId: fid,
    facilityName: f.facilityName,
    medicineId: mid,
    medicineName: f.medicineName,
    quantity: f.reorderQty,
    coverDaysAfter,
    shortageDate: f.shortageDate,
    orderBy: orderByDate ? orderByDate.toISOString().slice(0, 10) : null,
    orderByLabel,
    maths:
      `Order ${f.reorderQty} units: stock ${f.stock} + ${f.reorderQty} = ` +
      `${f.stock + f.reorderQty} units ÷ ${f.effectiveDailyUsage}/day = ` +
      `${Number.isFinite(coverDaysAfter) ? coverDaysAfter.toFixed(1) : "—"} days of cover.`,
    supplier: null,
  };
}

export interface EscalationDraft {
  escalated: boolean;
  to: string;
  subject: string;
  body: string;
  checks: {
    transferOptions: number;
    orderArrivesBy: string | null;
    orderInTime: boolean;
  };
}

/**
 * Escalation draft for a critical stockout nothing else can fix.
 * The tool verifies the claim itself: it only drafts when there is no
 * workable transfer AND an order cannot arrive before the shortage
 * date. Otherwise it returns escalated: false with the reason — the
 * agent cannot escalate a problem that has a fix.
 */
export function draftEscalation(
  facilityId: string,
  medicineId: string,
  asOf: Date,
): EscalationDraft | null {
  const fid = resolveFacilityId(facilityId);
  const mid = resolveMedicineId(medicineId);
  if (!fid || !mid) return null;
  const f = forecastLookup(fid, mid, asOf);
  if (!f) return null;
  const plan = rankTransfers(fid, mid, asOf);
  const leadDays =
    getDataset().stock.find((s) => s.facilityId === fid && s.medicineId === mid)
      ?.leadTimeDays ?? 0;
  const orderArrivesBy = new Date(asOf.getTime() + leadDays * DAY_MS);
  const shortage = f.shortageDate ? new Date(f.shortageDate + "T00:00:00") : null;
  const orderInTime = shortage ? orderArrivesBy.getTime() <= shortage.getTime() : false;
  const checks = {
    transferOptions: plan?.options.length ?? 0,
    orderArrivesBy: orderArrivesBy.toISOString().slice(0, 10),
    orderInTime,
  };
  const district =
    getDataset().facilities.find((fa) => fa.id === fid)?.district ?? "the district";
  const to = `District Health Office, ${district}`;
  const subject = `URGENT: ${f.medicineName} out of stock at ${f.facilityName}`;
  if ((plan?.options.length ?? 0) > 0 || orderInTime) {
    return {
      escalated: false,
      to,
      subject,
      body:
        `No escalation needed: ${f.facilityName} has ` +
        `${plan?.options.length ?? 0} transfer option(s) and an order placed now ` +
        `arrives ${orderArrivesBy.toISOString().slice(0, 10)}, ` +
        `${orderInTime ? "before" : "after"} the shortage date ` +
        `${f.shortageDate ?? "—"}.`,
      checks,
    };
  }
  return {
    escalated: true,
    to,
    subject,
    body:
      `${f.facilityName} (${district}) is out of ${f.medicineName}: ` +
      `${f.stock} units on hand, ${f.daysOfCover} days of cover, ` +
      `stockout ${f.shortageDate ?? "today"}. ` +
      `No facility in the demo dataset has spare ${f.medicineName} to transfer, ` +
      `and an order placed today arrives ${orderArrivesBy.toISOString().slice(0, 10)} — ` +
      `after the stockout. Request: emergency reallocation from the district ` +
      `reserve or an expedited order. Demo data — sample facilities, not live.`,
    checks,
  };
}

