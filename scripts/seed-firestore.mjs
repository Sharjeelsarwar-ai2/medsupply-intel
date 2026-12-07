// One-off Firestore seed upload — MedSupply Intel (PromptWars x TCU).
// Writes the EXACT current built-in seed (8 facilities, 12 medicines,
// 16 stock rows from src/data/seed.ts) into Firestore collections
// `facilities`, `medicines`, `stock` — one document per row, document
// id = the row id (e.g. `gojra-phc`, `paracetamol`).
//
// PREREQUISITES (do these first, in the Firebase console, under
// sharjeelsarwa12@gmail.com — a NEW project for MedSupply Intel only):
//   1. Create the Firebase project and enable Firestore (production mode).
//   2. Register a Web app and copy its config into the local `.env`
//      (VITE_FIREBASE_* — see `.env.example`).
//   3. Firestore rules must allow the write for this one run only:
//      either temporarily set `allow read, write: if true;` in the
//      console, run this script, then IMMEDIATELY replace the rules
//      with `firestore.rules` (read-only) — or run the script while
//      signed in via the console. The end state MUST be read-only
//      (see firestore.rules).
//
// Run (from the project root):  node scripts/seed-firestore.mjs
// Dry run (no writes, prints what WOULD be uploaded):
//                              node scripts/seed-firestore.mjs --dry-run
//
// The script reads the Firebase web config from `.env` (same file the
// app reads) — it never prints config values. Safe to re-run: writes
// are idempotent (set with merge), so re-seeding overwrites the same
// documents instead of duplicating them.

import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { FACILITIES, MEDICINES, STOCK } from "../src/data/seed.ts";

const DRY_RUN = process.argv.includes("--dry-run");

function readEnv() {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const envPath = join(root, ".env");
  const config = {};
  if (!existsSync(envPath)) return config;
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (match && match[2] && !match[2].startsWith("<")) config[match[1]] = match[2].trim();
  }
  return config;
}

const env = readEnv();
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};
const missing = Object.entries(config)
  .filter(([, v]) => !v)
  .map(([k]) => `VITE_FIREBASE_${k.replace(/([A-Z])/g, "_$1").toUpperCase()}`);
if (missing.length > 0) {
  console.error(
    `Missing Firebase config in .env (values, not names): ${missing.join(", ")}. ` +
      `Create the Firebase project first — see the header of this script.`,
  );
  process.exit(1);
}

console.log(
  `Seeding Firestore project "${config.projectId}": ` +
    `${FACILITIES.length} facilities, ${MEDICINES.length} medicines, ${STOCK.length} stock rows` +
    (DRY_RUN ? " (dry run — nothing will be written)" : ""),
);

if (DRY_RUN) {
  for (const f of FACILITIES) console.log(`  facilities/${f.id} — ${f.name}`);
  for (const m of MEDICINES) console.log(`  medicines/${m.id} — ${m.name}`);
  for (const s of STOCK) console.log(`  stock/${s.facilityId}__${s.medicineId} — ${s.stock} units`);
  process.exit(0);
}

const { initializeApp } = await import("firebase/app");
const { getFirestore, collection, doc, writeBatch } = await import("firebase/firestore");

const app = initializeApp(config);
const db = getFirestore(app);
const batch = writeBatch(db);
for (const f of FACILITIES) batch.set(doc(collection(db, "facilities"), f.id), f);
for (const m of MEDICINES) batch.set(doc(collection(db, "medicines"), m.id), m);
for (const s of STOCK) {
  batch.set(doc(collection(db, "stock"), `${s.facilityId}__${s.medicineId}`), s);
}
await batch.commit();
console.log("Seed upload complete. Verify the three collections in the Firebase console,");
console.log("then lock the rules down to firestore.rules (read-only) if they were opened.");
