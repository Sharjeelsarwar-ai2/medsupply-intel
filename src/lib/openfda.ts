// Live drug-shortage feed — MedSupply Intel (PromptWars x TCU).
// Real data from the U.S. Food & Drug Administration via openFDA:
// https://api.fda.gov/drug/shortages.json — free, no API key, CORS-open.
// Unauthenticated limit: 240 requests/minute and 1,000/day per IP, so
// the app fetches ONCE per page load and caches the result in this
// module (fetchShortages memoises the promise).
//
// What this feed IS: national-level U.S. shortage listings — generic
// name, company, therapeutic category, status, update date. What it is
// NOT: facility stock. It has no stock numbers, no facilities, no
// distances, and no Pakistan data — so it can NEVER power the seeded
// facility board. It is shown as its own clearly-labelled panel
// ("LIVE — REAL DATA", source + last_updated from the live response),
// and the seeded board keeps its DEMO — SAMPLE DATA labelling. The two
// must never be confused.
//
// Failure is honest: a failed fetch rejects, and the UI shows "Live
// shortages could not be loaded" — never fake rows.

export interface ShortageRow {
  genericName: string;
  status: string;
  company: string;
  therapeuticCategory: string;
  updateDate: string;
}

export interface ShortagesResult {
  /** Total current listings reported by openFDA (all pages, not just these rows). */
  total: number;
  /** `last_updated` from the live response meta, e.g. "2026-12-04". */
  lastUpdated: string;
  /** Current-status rows from the fetched page (max 100). */
  rows: ShortageRow[];
}

const ENDPOINT =
  "https://api.fda.gov/drug/shortages.json?search=" +
  encodeURIComponent('status:"Current"') +
  "&limit=100";

/** Parse one openFDA drug-shortages response into rows + meta.
    Defensive: missing fields become "Not stated", non-Current rows are
    dropped, malformed input yields an empty result instead of throwing. */
export function parseShortagesResponse(json: unknown): ShortagesResult {
  const empty: ShortagesResult = { total: 0, lastUpdated: "", rows: [] };
  if (!json || typeof json !== "object") return empty;
  const { meta, results } = json as {
    meta?: { results?: { total?: unknown }; last_updated?: unknown };
    results?: unknown;
  };
  const total = typeof meta?.results?.total === "number" ? meta.results.total : 0;
  const lastUpdated = typeof meta?.last_updated === "string" ? meta.last_updated : "";
  const rows: ShortageRow[] = [];
  if (Array.isArray(results)) {
    for (const r of results) {
      if (!r || typeof r !== "object") continue;
      const row = r as Record<string, unknown>;
      if (row.status !== "Current") continue;
      const category = Array.isArray(row.therapeutic_category)
        ? (row.therapeutic_category as unknown[]).find((c) => typeof c === "string")
        : undefined;
      rows.push({
        genericName: typeof row.generic_name === "string" ? row.generic_name : "Not stated",
        status: "Current",
        company: typeof row.company_name === "string" ? row.company_name : "Not stated",
        therapeuticCategory: typeof category === "string" ? category : "Not stated",
        updateDate: typeof row.update_date === "string" ? row.update_date : "Not stated",
      });
    }
  }
  return { total, lastUpdated, rows };
}

let cached: Promise<ShortagesResult> | null = null;

/** Fetch the live current-shortages page once per page load (cached).
    Rejects on network or HTTP failure — the caller shows the honest
    error state. A failure clears the cache so a retry can run. */
export function fetchShortages(): Promise<ShortagesResult> {
  if (!cached) {
    cached = fetch(ENDPOINT)
      .then(async (res) => {
        if (!res.ok) throw new Error(`openFDA request failed: HTTP ${res.status}`);
        return parseShortagesResponse(await res.json());
      })
      .catch((err) => {
        cached = null;
        throw err;
      });
  }
  return cached;
}
