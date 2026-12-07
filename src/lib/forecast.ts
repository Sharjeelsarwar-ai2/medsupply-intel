// Forecast module — MedSupply Intel (PromptWars x TCU).
// Pure, deterministic TypeScript: no Gemini, no network, no randomness.
// Gemini (later) only explains a forecast in plain words; it never decides
// a match or a number. Every function takes `asOf` so tests are exact.

import type { StockItem } from "../data/seed";

export type RiskLevel = "out" | "critical" | "warning" | "watch" | "ok";
export type ExpiryStatus = "expired" | "urgent" | "near" | "fine";

export interface Forecast {
  item: StockItem;
  /** Usage per day after the seasonal surge multiplier. */
  effectiveDailyUsage: number;
  /** Days of stock left at the effective usage rate. Infinity = no usage. */
  daysOfCover: number;
  /** Date the stock runs out at the effective rate (null when no usage). */
  shortageDate: Date | null;
  risk: RiskLevel;
  expiry: ExpiryStatus;
  /** Days until the batch expires (negative = already expired). */
  daysToExpiry: number;
  /** Stock level that should trigger a reorder: usage x lead time + 7 days buffer. */
  reorderPoint: number;
  /** Units to order to cover lead time + 14 days ahead, 0 when not needed. */
  reorderQty: number;
  /** Stock above reorder point + 30 days of usage — transferable surplus. */
  surplusUnits: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function daysBetween(from: Date, to: Date): number {
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((b - a) / DAY_MS);
}

export function riskFor(daysOfCover: number, stock: number): RiskLevel {
  if (stock <= 0) return "out";
  if (daysOfCover <= 4) return "critical";
  if (daysOfCover <= 10) return "warning";
  if (daysOfCover <= 21) return "watch";
  return "ok";
}

export function expiryFor(daysToExpiry: number): ExpiryStatus {
  if (daysToExpiry < 0) return "expired";
  if (daysToExpiry <= 14) return "urgent";
  if (daysToExpiry <= 45) return "near";
  return "fine";
}

export function forecastOne(item: StockItem, asOf: Date): Forecast {
  if (item.stock < 0) throw new Error("stock cannot be negative");
  if (item.dailyUsage < 0) throw new Error("dailyUsage cannot be negative");
  if (item.surgeFactor <= 0) throw new Error("surgeFactor must be positive");

  const effectiveDailyUsage = item.dailyUsage * item.surgeFactor;
  const daysOfCover =
    effectiveDailyUsage === 0 ? Infinity : item.stock / effectiveDailyUsage;
  const shortageDate =
    effectiveDailyUsage === 0
      ? null
      : new Date(asOf.getTime() + Math.floor(daysOfCover) * DAY_MS);
  const daysToExpiry = daysBetween(asOf, new Date(item.expiryDate + "T00:00:00"));
  const reorderPoint = effectiveDailyUsage * item.leadTimeDays + effectiveDailyUsage * 7;
  const target = effectiveDailyUsage * (item.leadTimeDays + 14);
  const reorderQty = Math.max(0, Math.ceil(target - item.stock));
  const surplusUnits = Math.max(
    0,
    Math.floor(item.stock - (reorderPoint + effectiveDailyUsage * 30)),
  );

  return {
    item,
    effectiveDailyUsage,
    daysOfCover,
    shortageDate,
    risk: riskFor(daysOfCover, item.stock),
    expiry: expiryFor(daysToExpiry),
    daysToExpiry,
    reorderPoint,
    reorderQty,
    surplusUnits,
  };
}

export function forecastAll(stock: StockItem[], asOf: Date): Forecast[] {
  return stock
    .map((item) => forecastOne(item, asOf))
    .sort((a, b) => a.daysOfCover - b.daysOfCover);
}

export function riskOrder(risk: RiskLevel): number {
  return { out: 0, critical: 1, warning: 2, watch: 3, ok: 4 }[risk];
}
