// Seeded DEMO data for MedSupply Intel (PromptWars x TCU).
// No real facilities, no real stock figures. Every number here is invented
// for the demo and labelled as such in the UI. Dates are ISO strings;
// "today" for the demo is Mon 7 Dec 2026, the day the build starts.

export type FacilityType =
  | "Primary Health Centre"
  | "Hospital"
  | "Rural Health Centre"
  | "Basic Health Unit";

export interface Facility {
  id: string;
  name: string;
  district: string;
  type: FacilityType;
  lat: number;
  lon: number;
}

export interface Medicine {
  id: string;
  name: string;
  category: string;
}

export interface StockItem {
  facilityId: string;
  medicineId: string;
  /** Units on hand (demo figure). */
  stock: number;
  /** Typical units used per day, before any seasonal surge. */
  dailyUsage: number;
  /** Seasonal surge multiplier, e.g. 1.5 = 50% more usage than usual. */
  surgeFactor: number;
  /** Days from order to delivery. */
  leadTimeDays: number;
  /** Batch expiry date, ISO YYYY-MM-DD. */
  expiryDate: string;
  batch: string;
}

export const FACILITIES: Facility[] = [
  { id: "gojra-phc", name: "Gojra Primary Health Centre", district: "Toba Tek Singh", type: "Primary Health Centre", lat: 31.15, lon: 72.68 },
  { id: "faisalabad-dhq", name: "Faisalabad DHQ Hospital", district: "Faisalabad", type: "Hospital", lat: 31.42, lon: 73.08 },
  { id: "lahore-jinnah", name: "Jinnah Hospital Lahore", district: "Lahore", type: "Hospital", lat: 31.48, lon: 74.29 },
  { id: "toba-dhq", name: "Toba Tek Singh DHQ Hospital", district: "Toba Tek Singh", type: "Hospital", lat: 30.97, lon: 72.48 },
  { id: "jhang-dhq", name: "Jhang DHQ Hospital", district: "Jhang", type: "Hospital", lat: 31.27, lon: 72.32 },
  { id: "samundri-rhc", name: "Samundri Rural Health Centre", district: "Faisalabad", type: "Rural Health Centre", lat: 31.06, lon: 72.96 },
  { id: "kamalia-thq", name: "Kamalia THQ Hospital", district: "Toba Tek Singh", type: "Hospital", lat: 30.73, lon: 72.65 },
  { id: "pirmahal-bhu", name: "Pirmahal Basic Health Unit", district: "Toba Tek Singh", type: "Basic Health Unit", lat: 30.77, lon: 72.43 },
];

export const MEDICINES: Medicine[] = [
  { id: "paracetamol", name: "Paracetamol 500mg", category: "Analgesic" },
  { id: "ors", name: "Oral Rehydration Salts", category: "Rehydration" },
  { id: "amoxicillin", name: "Amoxicillin 250mg", category: "Antibiotic" },
  { id: "insulin", name: "Insulin (soluble)", category: "Diabetes" },
  { id: "salbutamol", name: "Salbutamol Inhaler", category: "Respiratory" },
  { id: "metformin", name: "Metformin 500mg", category: "Diabetes" },
  { id: "ciprofloxacin", name: "Ciprofloxacin 500mg", category: "Antibiotic" },
  { id: "zinc", name: "Zinc Tablets 20mg", category: "Supplement" },
  { id: "saline", name: "Normal Saline IV 1000ml", category: "IV Fluid" },
  { id: "rabies-vaccine", name: "Anti-Rabies Vaccine", category: "Vaccine" },
  { id: "oxytocin", name: "Oxytocin Injection", category: "Maternal" },
  { id: "artemether", name: "Artemether-Lumefantrine", category: "Antimalarial" },
];

export const STOCK: StockItem[] = [
  // --- The brief's demo scenario: Gojra runs out of paracetamol in 4 days
  // in a seasonal surge, while Faisalabad (~35 km away) holds surplus
  // expiring in 45 days. The matcher (Tue) proposes that transfer.
  { facilityId: "gojra-phc", medicineId: "paracetamol", stock: 180, dailyUsage: 30, surgeFactor: 1.5, leadTimeDays: 5, expiryDate: "2027-03-15", batch: "PCM-2411" },
  { facilityId: "faisalabad-dhq", medicineId: "paracetamol", stock: 2400, dailyUsage: 40, surgeFactor: 1.0, leadTimeDays: 5, expiryDate: "2027-01-21", batch: "PCM-2388" },
  // --- Critical: ORS at Samundri, surge, ~3 days left
  { facilityId: "samundri-rhc", medicineId: "ors", stock: 90, dailyUsage: 25, surgeFactor: 1.4, leadTimeDays: 4, expiryDate: "2027-02-10", batch: "ORS-1902" },
  { facilityId: "faisalabad-dhq", medicineId: "ors", stock: 1500, dailyUsage: 35, surgeFactor: 1.2, leadTimeDays: 4, expiryDate: "2027-04-01", batch: "ORS-1910" },
  // --- Out of stock now: amoxicillin at Toba Tek Singh
  { facilityId: "toba-dhq", medicineId: "amoxicillin", stock: 0, dailyUsage: 22, surgeFactor: 1.0, leadTimeDays: 7, expiryDate: "2027-05-20", batch: "AMX-0771" },
  { facilityId: "lahore-jinnah", medicineId: "amoxicillin", stock: 900, dailyUsage: 30, surgeFactor: 1.0, leadTimeDays: 7, expiryDate: "2027-06-11", batch: "AMX-0780" },
  // --- Warning + urgent expiry: insulin at Lahore, 13 days to expiry
  { facilityId: "lahore-jinnah", medicineId: "insulin", stock: 60, dailyUsage: 8, surgeFactor: 1.0, leadTimeDays: 6, expiryDate: "2026-12-20", batch: "INS-5520" },
  { facilityId: "kamalia-thq", medicineId: "insulin", stock: 140, dailyUsage: 6, surgeFactor: 1.0, leadTimeDays: 6, expiryDate: "2027-05-02", batch: "INS-5531" },
  // --- Watch / healthy stock for the rest of the board
  { facilityId: "jhang-dhq", medicineId: "salbutamol", stock: 320, dailyUsage: 12, surgeFactor: 1.3, leadTimeDays: 5, expiryDate: "2027-08-14", batch: "SAL-3105" },
  { facilityId: "gojra-phc", medicineId: "metformin", stock: 500, dailyUsage: 18, surgeFactor: 1.0, leadTimeDays: 5, expiryDate: "2027-09-30", batch: "MET-4412" },
  { facilityId: "toba-dhq", medicineId: "ciprofloxacin", stock: 260, dailyUsage: 14, surgeFactor: 1.0, leadTimeDays: 7, expiryDate: "2027-01-30", batch: "CIP-9021" },
  { facilityId: "pirmahal-bhu", medicineId: "zinc", stock: 420, dailyUsage: 10, surgeFactor: 1.2, leadTimeDays: 4, expiryDate: "2027-07-19", batch: "ZNC-1187" },
  { facilityId: "jhang-dhq", medicineId: "saline", stock: 800, dailyUsage: 25, surgeFactor: 1.0, leadTimeDays: 3, expiryDate: "2027-11-01", batch: "NS-6603" },
  { facilityId: "lahore-jinnah", medicineId: "rabies-vaccine", stock: 45, dailyUsage: 2, surgeFactor: 1.0, leadTimeDays: 10, expiryDate: "2027-02-28", batch: "ARV-2044" },
  { facilityId: "kamalia-thq", medicineId: "oxytocin", stock: 110, dailyUsage: 4, surgeFactor: 1.0, leadTimeDays: 6, expiryDate: "2027-04-22", batch: "OXY-7319" },
  { facilityId: "samundri-rhc", medicineId: "artemether", stock: 200, dailyUsage: 5, surgeFactor: 1.6, leadTimeDays: 8, expiryDate: "2027-10-05", batch: "ART-8850" },
];

export function facilityName(id: string): string {
  return FACILITIES.find((f) => f.id === id)?.name ?? id;
}

export function medicineName(id: string): string {
  return MEDICINES.find((m) => m.id === id)?.name ?? id;
}
