// Forecast validation set — same discipline as Khoon-e-Hayat's matcher tests.
// Run: node --test src/lib/forecast.test.ts
// (Node 24 runs .ts directly; the module uses only erasable types.)

import test from "node:test";
import assert from "node:assert/strict";
import { forecastOne, forecastAll, riskFor, expiryFor } from "./forecast.ts";
import { STOCK } from "../data/seed.ts";

const AS_OF = new Date("2026-12-07T00:00:00");
const base = {
  facilityId: "gojra-phc",
  medicineId: "paracetamol",
  stock: 180,
  dailyUsage: 30,
  surgeFactor: 1.5,
  leadTimeDays: 5,
  expiryDate: "2027-03-15",
  batch: "PCM-2411",
};

test("days-of-cover: 180 units at 30/day with 1.5x surge = 4 days", () => {
  const f = forecastOne(base, AS_OF);
  assert.equal(f.effectiveDailyUsage, 45);
  assert.equal(f.daysOfCover, 4);
  assert.equal(f.risk, "critical");
  assert.equal(f.shortageDate?.toISOString().slice(0, 10), "2026-12-11");
});

test("no surge: 120 units at 30/day = 4 days, shortage in 4 days", () => {
  const f = forecastOne({ ...base, stock: 120, surgeFactor: 1 }, AS_OF);
  assert.equal(f.daysOfCover, 4);
  assert.equal(f.shortageDate?.toISOString().slice(0, 10), "2026-12-11");
});

test("zero stock is out, with 0 days of cover and shortage today", () => {
  const f = forecastOne({ ...base, stock: 0 }, AS_OF);
  assert.equal(f.risk, "out");
  assert.equal(f.daysOfCover, 0);
  assert.equal(f.shortageDate?.toISOString().slice(0, 10), "2026-12-07");
});

test("zero daily usage never runs out", () => {
  const f = forecastOne({ ...base, dailyUsage: 0 }, AS_OF);
  assert.equal(f.daysOfCover, Infinity);
  assert.equal(f.shortageDate, null);
  assert.equal(f.risk, "ok");
});

test("risk thresholds: 10 days warning, 11 watch, 22 ok", () => {
  assert.equal(riskFor(10, 100), "warning");
  assert.equal(riskFor(11, 100), "watch");
  assert.equal(riskFor(22, 100), "ok");
  assert.equal(riskFor(4, 100), "critical");
  assert.equal(riskFor(0, 0), "out");
});

test("expiry flags: 45 days near, 14 urgent, past expired", () => {
  assert.equal(expiryFor(45), "near");
  assert.equal(expiryFor(46), "fine");
  assert.equal(expiryFor(14), "urgent");
  assert.equal(expiryFor(-1), "expired");
  const f = forecastOne({ ...base, expiryDate: "2026-12-20" }, AS_OF);
  assert.equal(f.daysToExpiry, 13);
  assert.equal(f.expiry, "urgent");
});

test("reorder point: usage x lead time + 7-day buffer; qty covers lead + 14 days", () => {
  // effective usage 45/day, lead 5: reorder point = 45*5 + 45*7 = 540
  // target = 45*(5+14) = 855; stock 180 -> order 675
  const f = forecastOne(base, AS_OF);
  assert.equal(f.reorderPoint, 540);
  assert.equal(f.reorderQty, 675);
});

test("surplus: Faisalabad paracetamol has transferable surplus, Gojra has none", () => {
  const faisalabad = STOCK.find(
    (s) => s.facilityId === "faisalabad-dhq" && s.medicineId === "paracetamol",
  )!;
  const gojra = STOCK.find(
    (s) => s.facilityId === "gojra-phc" && s.medicineId === "paracetamol",
  )!;
  const fSurplus = forecastOne(faisalabad, AS_OF);
  assert.equal(fSurplus.expiry, "near"); // expires 2027-01-21, 45 days out
  assert.ok(fSurplus.surplusUnits > 0, `expected surplus, got ${fSurplus.surplusUnits}`);
  assert.equal(forecastOne(gojra, AS_OF).surplusUnits, 0);
});

test("seed forecast: the brief's scenario flags Gojra paracetamol critical", () => {
  const all = forecastAll(STOCK, AS_OF);
  const gojra = all.find(
    (f) => f.item.facilityId === "gojra-phc" && f.item.medicineId === "paracetamol",
  )!;
  assert.equal(gojra.risk, "critical");
  assert.equal(gojra.daysOfCover, 4);
  // Critical first: the first rows are out/critical, never ok
  assert.ok(["out", "critical"].includes(all[0].risk));
  assert.ok(all.filter((f) => f.risk === "critical" || f.risk === "out").length >= 3);
});

test("negative stock or usage is rejected, not silently computed", () => {
  assert.throws(() => forecastOne({ ...base, stock: -1 }, AS_OF), /negative/);
  assert.throws(() => forecastOne({ ...base, dailyUsage: -5 }, AS_OF), /negative/);
  assert.throws(() => forecastOne({ ...base, surgeFactor: 0 }, AS_OF), /positive/);
});
