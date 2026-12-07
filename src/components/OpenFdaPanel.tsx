// Live drug-shortage panel — MedSupply Intel (PromptWars x TCU).
// REAL data, fetched live from the U.S. FDA via openFDA at page load
// (src/lib/openfda.ts — free, no key, fetched once and cached).
// This panel is deliberately separate from the seeded facility board:
// it shows national-level U.S. shortage listings (drug, company,
// category, status, update date) and carries NONE of the board's
// numbers. It has no stock figures, no facilities, and no Pakistan
// data — and it says so. If the fetch fails, the panel says so
// honestly instead of rendering fake rows.

import { useEffect, useState } from "react";
import { Activity } from "lucide-react";
import { fetchShortages, type ShortagesResult } from "../lib/openfda";
import { SectionHead } from "./ui";
import { Reveal } from "./motion";

type PanelState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; data: ShortagesResult };

/** "2026-12-04" → "4 Dec 2026" (en-GB). Falls back to the raw string. */
function formatDate(iso: string): string {
  if (!iso) return "date unknown";
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

const SHOWN_ROWS = 10;

export default function OpenFdaPanel() {
  const [state, setState] = useState<PanelState>({ status: "loading" });

  useEffect(() => {
    let live = true;
    fetchShortages()
      .then((data) => {
        if (live) setState({ status: "ready", data });
      })
      .catch(() => {
        if (live) setState({ status: "error" });
      });
    return () => {
      live = false;
    };
  }, []);

  return (
    <section
      id="live-shortages"
      aria-label="Live drug shortages — real data from the U.S. FDA"
      className="scroll-mt-24 border-t border-paper-ink/10 bg-paper-2"
    >
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <SectionHead
          title={
            <>
              Live drug shortages — <span className="text-green-deep">real data.</span>
            </>
          }
          sub="A live feed from the U.S. Food & Drug Administration — not the demo board. Every row below comes from openFDA at page load; nothing here is seeded or invented. U.S. national listings only: no facility stock, no Pakistan data."
        />

        <Reveal delay={0.05} className="mt-8">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-green-deep px-3 py-1 text-[11px] font-bold tracking-wide text-white">
              <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-white" />
              LIVE — REAL DATA
            </span>
            <span className="font-semibold text-paper-muted">
              Source: U.S. Food &amp; Drug Administration, via openFDA
              {state.status === "ready" && (
                <> · Data last updated {formatDate(state.data.lastUpdated)}</>
              )}
            </span>
          </div>
        </Reveal>

        <Reveal className="mt-6">
          <div className="surface overflow-hidden">
            {state.status === "loading" && (
              <p className="flex items-center gap-2.5 px-6 py-8 text-sm text-paper-muted">
                <Activity className="h-4 w-4 animate-pulse" aria-hidden="true" />
                Loading live shortage data from openFDA…
              </p>
            )}

            {state.status === "error" && (
              <p className="px-6 py-8 text-sm font-semibold text-red-deep">
                Live shortages could not be loaded — check your connection and reload the page.
              </p>
            )}

            {state.status === "ready" && (
              <>
                <ul className="divide-y divide-paper-ink/10">
                  {state.data.rows.slice(0, SHOWN_ROWS).map((row, i) => (
                    <li
                      key={`${row.genericName}-${row.company}-${i}`}
                      className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-6 py-4"
                    >
                      <p className="text-sm">
                        <span className="font-semibold">{row.genericName}</span>
                        <span className="text-paper-muted"> — {row.company}</span>
                      </p>
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-paper-muted">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-green-deep/10 px-2.5 py-0.5 font-semibold text-green-deep">
                          <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-green-deep" />
                          CURRENT
                        </span>
                        <span>{row.therapeuticCategory}</span>
                        <span className="font-mono tabular-nums">
                          Updated {formatDate(row.updateDate)}
                        </span>
                      </p>
                    </li>
                  ))}
                </ul>
                <p className="border-t border-paper-ink/10 bg-paper px-6 py-3 text-xs text-paper-muted">
                  Showing {Math.min(SHOWN_ROWS, state.data.rows.length)} of{" "}
                  {state.data.total.toLocaleString("en-GB")} current U.S. listings · Fetched
                  live from openFDA at page load · openFDA data is not validated for
                  clinical use.
                </p>
              </>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
