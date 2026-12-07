// Data-source tests — MedSupply Intel (PromptWars x TCU).
// The loader falls back to the built-in seed whenever Firestore is
// unconfigured, unreachable, or invalid; the logic functions read the
// CURRENT dataset, so a swapped dataset changes what the tools see.
// Run: node --test src/lib/data-source.test.ts

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  getDataset,
  setDataset,
  resetDataset,
  loadDataset,
  datasetSource,
  isValidDataset,
  facilityName,
  seedDataset,
  type Dataset,
} from "./data-source.ts";
import { forecastLookup } from "./agents/logic.ts";

const AS_OF = new Date("2026-12-07T00:00:00");

test("unconfigured: loadDataset returns the seed dataset (no Firebase env in tests)", async () => {
  const { dataset, source } = await loadDataset();
  assert.equal(source, "seed");
  assert.equal(dataset.facilities.length, 8);
  assert.equal(dataset.medicines.length, 12);
  assert.equal(dataset.stock.length, 16);
  assert.equal(datasetSource(), "seed");
});

test("validation: the seed dataset is valid", () => {
  assert.equal(isValidDataset(seedDataset), true);
});

test("validation: a stock row pointing at an unknown facility is rejected", () => {
  const bad: Dataset = {
    ...seedDataset,
    stock: [
      ...seedDataset.stock,
      {
        facilityId: "nowhere",
        medicineId: "paracetamol",
        stock: 10,
        dailyUsage: 1,
        surgeFactor: 1,
        leadTimeDays: 5,
        expiryDate: "2027-01-01",
        batch: "X-1",
      },
    ],
  };
  assert.equal(isValidDataset(bad), false);
});

test("validation: negative stock and a bad expiry date are rejected", () => {
  const badStock: Dataset = {
    ...seedDataset,
    stock: seedDataset.stock.map((s, i) => (i === 0 ? { ...s, stock: -5 } : s)),
  };
  assert.equal(isValidDataset(badStock), false);
  const badDate: Dataset = {
    ...seedDataset,
    stock: seedDataset.stock.map((s, i) => (i === 0 ? { ...s, expiryDate: "not-a-date" } : s)),
  };
  assert.equal(isValidDataset(badDate), false);
  assert.equal(isValidDataset(null), false);
  assert.equal(isValidDataset({}), false);
});

test("setDataset: logic functions read the swapped dataset, then reset restores the seed", () => {
  try {
    // Gojra paracetamol stock 0 → the lookup must now report "out".
    const modified: Dataset = {
      ...seedDataset,
      stock: seedDataset.stock.map((s) =>
        s.facilityId === "gojra-phc" && s.medicineId === "paracetamol"
          ? { ...s, stock: 0 }
          : s,
      ),
    };
    setDataset(modified, "firestore");
    assert.equal(datasetSource(), "firestore");
    const f = forecastLookup("gojra-phc", "paracetamol", AS_OF);
    assert.equal(f?.risk, "out");
    assert.equal(f?.stock, 0);

    // A renamed facility shows its new name through the name helper.
    const renamed: Dataset = {
      ...seedDataset,
      facilities: seedDataset.facilities.map((fac) =>
        fac.id === "gojra-phc" ? { ...fac, name: "Gojra Test Centre" } : fac,
      ),
    };
    setDataset(renamed, "firestore");
    assert.equal(facilityName("gojra-phc"), "Gojra Test Centre");
  } finally {
    resetDataset();
  }
  assert.equal(datasetSource(), "seed");
  assert.equal(getDataset(), seedDataset);
  assert.equal(facilityName("gojra-phc"), "Gojra Primary Health Centre");
  const f = forecastLookup("gojra-phc", "paracetamol", AS_OF);
  assert.equal(f?.risk, "critical");
  assert.equal(f?.stock, 180);
});
