// Data source — MedSupply Intel (PromptWars x TCU).
// One place owns the dataset the whole app reads: facilities, medicines,
// and stock rows. Two sources, in priority order:
//
//   1. Firestore — when the Firebase project is configured
//      (VITE_FIREBASE_* env vars) and the collections load and validate.
//      Collections: `facilities`, `medicines`, `stock`, one document per
//      row, document id = the row id (e.g. `gojra-phc`, `paracetamol`).
//   2. Built-in sample data — `src/data/seed.ts`, used when Firestore is
//      unconfigured, unreachable, or returns invalid rows. Same fallback
//      pattern Khoon-e-Hayat uses. The board renders identically either
//      way; only the source line in the board header changes.
//
// The rows in Firestore are the SAME seeded sample rows (uploaded once
// by `scripts/seed-firestore.mjs`) until a facility enters real stock —
// so the DEMO — SAMPLE DATA labelling stays correct whichever source
// loads. Nothing here invents data: Firestore rows are read as-is, and
// anything that fails validation is rejected wholesale (fallback to
// seed), never patched up silently.
//
// The forecast (`src/lib/forecast.ts`) and agent logic
// (`src/lib/agents/logic.ts`) read through `getDataset()`, so they work
// on whichever dataset is loaded. The pure functions stay testable: the
// default dataset is the seed, and tests can `setDataset()` a custom
// one and `resetDataset()` afterwards.

import {
  FACILITIES,
  MEDICINES,
  STOCK,
  type Facility,
  type Medicine,
  type StockItem,
} from "../data/seed.ts";
import { firebaseConfig } from "./firebase-config.ts";

export interface Dataset {
  facilities: Facility[];
  medicines: Medicine[];
  stock: StockItem[];
}

export type DataSource = "firestore" | "seed";

/** The built-in sample dataset (8 facilities, 12 medicines, 16 rows). */
export const seedDataset: Dataset = {
  facilities: FACILITIES,
  medicines: MEDICINES,
  stock: STOCK,
};

let current: Dataset = seedDataset;
let source: DataSource = "seed";

/** The dataset the app currently reads (seed until Firestore loads). */
export function getDataset(): Dataset {
  return current;
}

/** Where the current dataset came from. */
export function datasetSource(): DataSource {
  return source;
}

/** Swap in a dataset (used by the Firestore loader and by tests). */
export function setDataset(dataset: Dataset, from: DataSource = "seed"): void {
  current = dataset;
  source = from;
}

/** Back to the built-in sample data. */
export function resetDataset(): void {
  current = seedDataset;
  source = "seed";
}

/** Facility name for an id, from the current dataset (id when unknown). */
export function facilityName(id: string): string {
  return current.facilities.find((f) => f.id === id)?.name ?? id;
}

/** Medicine name for an id, from the current dataset (id when unknown). */
export function medicineName(id: string): string {
  return current.medicines.find((m) => m.id === id)?.name ?? id;
}

// ---------------------------------------------------------------------------
// Validation — a Firestore dataset is all-or-nothing. One bad row rejects
// the whole load and the app falls back to the seed, instead of showing a
// board built from half-valid data.
// ---------------------------------------------------------------------------

function isFiniteNumber(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === "string" && v.length > 0;
}

export function isValidDataset(value: unknown): value is Dataset {
  if (!value || typeof value !== "object") return false;
  const { facilities, medicines, stock } = value as Dataset;
  if (!Array.isArray(facilities) || !Array.isArray(medicines) || !Array.isArray(stock)) {
    return false;
  }
  for (const f of facilities) {
    if (
      !isNonEmptyString(f?.id) ||
      !isNonEmptyString(f?.name) ||
      !isNonEmptyString(f?.district) ||
      !isNonEmptyString(f?.type) ||
      !isFiniteNumber(f?.lat) ||
      !isFiniteNumber(f?.lon)
    ) {
      return false;
    }
  }
  const facilityIds = new Set(facilities.map((f) => f.id));
  for (const m of medicines) {
    if (!isNonEmptyString(m?.id) || !isNonEmptyString(m?.name) || !isNonEmptyString(m?.category)) {
      return false;
    }
  }
  const medicineIds = new Set(medicines.map((m) => m.id));
  for (const s of stock) {
    if (
      !isNonEmptyString(s?.facilityId) ||
      !isNonEmptyString(s?.medicineId) ||
      !isFiniteNumber(s?.stock) ||
      s.stock < 0 ||
      !isFiniteNumber(s?.dailyUsage) ||
      s.dailyUsage < 0 ||
      !isFiniteNumber(s?.surgeFactor) ||
      s.surgeFactor <= 0 ||
      !isFiniteNumber(s?.leadTimeDays) ||
      s.leadTimeDays < 0 ||
      !isNonEmptyString(s?.expiryDate) ||
      Number.isNaN(Date.parse(s.expiryDate)) ||
      !isNonEmptyString(s?.batch)
    ) {
      return false;
    }
    // Referential integrity: every stock row must point at a facility
    // and a medicine that exist in the same dataset.
    if (!facilityIds.has(s.facilityId) || !medicineIds.has(s.medicineId)) {
      return false;
    }
  }
  return true;
}

// ---------------------------------------------------------------------------
// Firestore loader — dynamic import, so the Firebase SDK is a separate
// lazy chunk and is never downloaded when the app is unconfigured.
// ---------------------------------------------------------------------------

const LOAD_TIMEOUT_MS = 8000;

function timeout(ms: number): Promise<never> {
  return new Promise((_, reject) =>
    setTimeout(() => reject(new Error(`Firestore load timed out after ${ms} ms`)), ms),
  );
}

/**
 * Load the dataset: Firestore when configured and reachable, otherwise
 * the built-in sample data. Never throws — on any failure it logs a
 * warning and falls back to the seed, so the board always renders.
 */
export async function loadDataset(): Promise<{ dataset: Dataset; source: DataSource }> {
  const config = firebaseConfig();
  if (!config) return { dataset: seedDataset, source: "seed" };
  try {
    const { initializeApp, getApps } = await import("firebase/app");
    const { getFirestore, collection, getDocs } = await import("firebase/firestore");
    const app = getApps().length > 0 ? getApps()[0] : initializeApp(config);
    const db = getFirestore(app);
    const [facSnap, medSnap, stockSnap] = await Promise.race([
      Promise.all([
        getDocs(collection(db, "facilities")),
        getDocs(collection(db, "medicines")),
        getDocs(collection(db, "stock")),
      ]),
      timeout(LOAD_TIMEOUT_MS),
    ]);
    const dataset: Dataset = {
      facilities: facSnap.docs.map((d) => d.data() as Facility),
      medicines: medSnap.docs.map((d) => d.data() as Medicine),
      stock: stockSnap.docs.map((d) => d.data() as StockItem),
    };
    if (!isValidDataset(dataset)) {
      throw new Error("Firestore data failed validation — falling back to built-in sample data");
    }
    setDataset(dataset, "firestore");
    return { dataset, source: "firestore" };
  } catch (err) {
    console.warn("[MedSupply] Firestore unavailable, using built-in sample data:", err);
    resetDataset();
    return { dataset: seedDataset, source: "seed" };
  }
}
