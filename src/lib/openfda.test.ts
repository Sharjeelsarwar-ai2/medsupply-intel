// openFDA parser tests — MedSupply Intel (PromptWars x TCU).
// Canned sample response only — no network in tests. The live fetch is
// verified separately in the browser (see STATUS.md).
// Run: node --test src/lib/openfda.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import { parseShortagesResponse } from "./openfda.ts";

// Shape of a real openFDA drug-shortages response (fields as returned
// 8 Dec 2026; values trimmed to what the parser reads).
const SAMPLE = {
  meta: {
    disclaimer: "Do not rely on openFDA to make decisions regarding medical care.",
    last_updated: "2026-12-04",
    results: { skip: 0, limit: 100, total: 1597 },
  },
  results: [
    {
      generic_name: "Etomidate Injection",
      status: "Current",
      company_name: "Mylan Institutional, a Viatris Company",
      therapeutic_category: ["Anesthesia"],
      update_date: "12/04/2026",
    },
    {
      generic_name: "Sodium Acetate Injection",
      status: "Current",
      company_name: "Hospira, Inc.",
      therapeutic_category: ["Electrolyte"],
      update_date: "12/03/2026",
    },
    {
      generic_name: "Old Drug",
      status: "Resolved",
      company_name: "Acme",
      therapeutic_category: ["Other"],
      update_date: "11/01/2026",
    },
    {
      generic_name: "Mystery Drug",
      status: "Current",
      update_date: "12/01/2026",
    },
  ],
};

test("parser: keeps Current rows, drops Resolved, reads meta", () => {
  const parsed = parseShortagesResponse(SAMPLE);
  assert.equal(parsed.total, 1597);
  assert.equal(parsed.lastUpdated, "2026-12-04");
  assert.equal(parsed.rows.length, 3);
  assert.deepEqual(parsed.rows[0], {
    genericName: "Etomidate Injection",
    status: "Current",
    company: "Mylan Institutional, a Viatris Company",
    therapeuticCategory: "Anesthesia",
    updateDate: "12/04/2026",
  });
  assert.equal(parsed.rows[1].genericName, "Sodium Acetate Injection");
});

test("parser: missing company/category become 'Not stated', never undefined", () => {
  const parsed = parseShortagesResponse(SAMPLE);
  const mystery = parsed.rows.find((r) => r.genericName === "Mystery Drug");
  assert.ok(mystery);
  assert.equal(mystery.company, "Not stated");
  assert.equal(mystery.therapeuticCategory, "Not stated");
  assert.equal(mystery.updateDate, "12/01/2026");
});

test("parser: malformed input yields an empty result, never throws", () => {
  for (const bad of [null, undefined, {}, [], "nope", { results: "nope" }]) {
    const parsed = parseShortagesResponse(bad);
    assert.equal(parsed.total, 0);
    assert.equal(parsed.lastUpdated, "");
    assert.deepEqual(parsed.rows, []);
  }
});
