import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { MotionConfig } from "motion/react";
import { ArrowDown } from "lucide-react";
import {
  getDataset,
  loadDataset,
  type Dataset,
  type DataSource,
} from "./lib/data-source";
import { forecastAll } from "./lib/forecast";
import { rankTransfers } from "./lib/agents/logic";
import { NEXT_STATE, type RowState } from "./components/format";
import type { TransferTarget } from "./components/BoardRow";
import Nav from "./components/Nav";
import Intro from "./components/Intro";
import SideNav from "./components/SideNav";
import Hero from "./components/Hero";
import Problem from "./components/Problem";
import HowItWorks from "./components/HowItWorks";
import LiveBoard from "./components/LiveBoard";
import OpenFdaPanel from "./components/OpenFdaPanel";
import SiteFooter from "./components/SiteFooter";
import { Reveal } from "./components/motion";

// The Agents section pulls in LangChain (~1 MB). Lazy-load it so the
// heavy agent code is a separate chunk, not in the first paint.
const Agents = lazy(() => import("./components/Agents"));

// Same for the floating support agent: the pill and its LangChain
// agent load in their own chunk; the first paint stays light.
const SupportAgent = lazy(() => import("./components/SupportAgent"));

// Demo "today" — Mon 7 Dec 2026, the day the build starts.
const AS_OF = new Date("2026-12-07T00:00:00");

export default function App() {
  // Dataset: Firestore when configured and reachable, otherwise the
  // built-in sample data (src/lib/data-source.ts). The board renders
  // identically either way — only the source line in the board header
  // changes. Loading is async, so the first paint uses the seed and
  // re-renders with Firestore rows if they load.
  const [dataset, setDataset] = useState<Dataset>(() => getDataset());
  const [dataSource, setDataSource] = useState<DataSource>("seed");
  useEffect(() => {
    let live = true;
    loadDataset().then(({ dataset: loaded, source }) => {
      if (live) {
        setDataset(loaded);
        setDataSource(source);
      }
    });
    return () => {
      live = false;
    };
  }, []);

  const forecasts = useMemo(() => forecastAll(dataset.stock, AS_OF), [dataset]);
  const critical = forecasts.filter((f) => f.risk === "out" || f.risk === "critical");
  const expiring = forecasts.filter((f) => f.expiry === "urgent" || f.expiry === "near");
  const toOrder = forecasts.filter((f) => f.reorderQty > 0 && f.risk !== "ok");
  const actToday = forecasts.filter((f) => f.risk === "warning" || f.risk === "watch");
  const healthy = forecasts.filter((f) => f.risk === "ok");

  // Demo workflow state for board rows. All rows start "New"; the state
  // is set by the visitor in this demo session — not a real facility claim.
  const [states, setStates] = useState<Record<string, RowState>>({});
  const stateFor = (key: string): RowState => states[key] ?? "New";
  const cycleState = (key: string) =>
    setStates((s) => ({ ...s, [key]: NEXT_STATE[s[key] ?? "New"] }));
  const markState = (key: string, state: RowState) => setStates((s) => ({ ...s, [key]: state }));

  // The brief's scenario, as real forecast rows: Gojra runs out of
  // paracetamol in 4 days in a surge; Faisalabad (~48 km away,
  // straight-line from the seed coordinates) holds surplus.
  const scenario = useMemo(() => {
    const shortage = forecasts.find(
      (f) => f.item.facilityId === "gojra-phc" && f.item.medicineId === "paracetamol",
    );
    const surplus = forecasts.find(
      (f) => f.item.facilityId === "faisalabad-dhq" && f.item.medicineId === "paracetamol",
    );
    return shortage && surplus ? { shortage, surplus } : null;
  }, [forecasts]);

  // Transfer target for a board row, from the MATCHER agent's own
  // ranking (src/lib/agents/tools.ts) — not a hardcoded line. The
  // matcher ranks spare stock by distance (haversine from the seed
  // facility coordinates), then earliest expiry. One consequence, stated
  // plainly: the distance is now the computed straight-line ≈48 km for
  // Gojra–Faisalabad, not the brief's rough "≈35 km" — the board and the
  // agent now agree on one number.
  const transferFor = (f: (typeof forecasts)[number]): TransferTarget | null => {
    const plan = rankTransfers(f.item.facilityId, f.item.medicineId, AS_OF);
    const best = plan?.options[0];
    if (!best) return null;
    return {
      units: best.units,
      facility: best.donorName,
      km: `≈${Math.round(best.km)} km`,
    };
  };

  // MotionConfig reducedMotion="user": when the visitor prefers
  // reduced motion, every motion component on the page jumps straight
  // to its final state — no entrance, no count-up, no parallax.
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-paper text-paper-ink lg:pl-24">
      {/* Animated intro — a rolling pill that splits to open the app.
          Purely visual: the dataset load and openFDA fetch run
          underneath it, and it unmounts after ~1.45s. */}
      <Intro />
      <Nav />
      <SideNav />
      <main>
        <Hero
          criticalCount={critical.length}
          expiringCount={expiring.length}
          facilityCount={dataset.facilities.length}
          medicineCount={new Set(dataset.stock.map((s) => s.medicineId)).size}
          topCritical={critical.slice(0, 3)}
          toOrderCount={toOrder.length}
          asOf={AS_OF}
          stateFor={stateFor}
          cycleState={cycleState}
          markState={markState}
          transferFor={transferFor}
        />
        <Problem scenario={scenario} />
        <HowItWorks />
        <LiveBoard
          forecasts={forecasts}
          expiring={expiring}
          toOrder={toOrder}
          counts={{ critical: critical.length, actToday: actToday.length, healthy: healthy.length }}
          asOf={AS_OF}
          stateFor={stateFor}
          cycleState={cycleState}
          markState={markState}
          transferFor={transferFor}
          dataSource={dataSource}
        />
        <Suspense
          fallback={
            <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
              <p className="text-xs text-paper-muted">Loading the agent crew…</p>
            </div>
          }
        >
          <Agents forecasts={forecasts} asOf={AS_OF} />
        </Suspense>

        {/* Live U.S. drug-shortage feed — REAL data from the FDA via
            openFDA, in its own clearly-labelled panel. It is NOT the
            demo board: no facility stock, no Pakistan data, no numbers
            shared with the forecast. */}
        <OpenFdaPanel />
      </main>

      {/* Closing call to action — the primary button, repeated once.
          One slow light drifting on the solid field, behind the copy. */}
      <section
        aria-label="See the live board"
        className="relative overflow-hidden border-t border-paper-ink/10 bg-field-cta"
      >
        <div aria-hidden="true" className="cta-glow" />
        <Reveal className="relative">
          <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-5 py-14 sm:px-8">
            <a href="#live-board" className="btn btn-primary group px-6 py-3.5 text-sm">
              See the live board{" "}
              <ArrowDown
                className="h-4 w-4 transition-transform duration-300 group-hover:translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </Reveal>
      </section>

      <SiteFooter />

      {/* Floating support agent — pill in the lower-right corner, chat
          panel docked above it. Lazy chunk, same as the agent crew. */}
      <Suspense fallback={null}>
        <SupportAgent asOf={AS_OF} />
      </Suspense>
      </div>
    </MotionConfig>
  );
}
