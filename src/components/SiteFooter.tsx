import { Cross } from "lucide-react";
import { Reveal } from "./motion";

export default function SiteFooter() {
  return (
    <footer className="border-t border-paper-ink/10 bg-paper-2">
      <Reveal className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 md:grid-cols-[1.2fr_1.4fr_1fr]">
          <div>
            <p className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-deep text-white shadow-[0_6px_16px_-6px_rgb(39_106_24/0.5)]">
                <Cross className="h-5 w-5" strokeWidth={2.75} aria-hidden="true" />
              </span>
              <span className="font-display text-lg font-extrabold tracking-wide">
                MEDSUPPLY <span className="text-green-deep">INTEL</span>
              </span>
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-paper-muted">
              Medicine-supply intelligence for last-mile health facilities — forecast
              shortages before they happen, and match surplus to shortage.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold">Demo data — read this first</h3>
            <p className="mt-3 text-sm leading-relaxed text-paper-muted">
              MedSupply Intel is a demo. The data is seeded sample data — 8 facilities,
              12 medicines, 16 stock rows, demo date Mon 7 Dec 2026. No real facilities,
              no real stock figures. Forecasts support ordering decisions — they do not
              replace pharmacist judgement. Demo data only.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold">How the numbers work</h3>
            <p className="mt-3 text-sm leading-relaxed text-paper-muted">
              Forecast method: days of cover = stock ÷ daily usage, with the seasonal
              surge baked in. Deterministic — no AI decides a number.
            </p>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-paper-ink/10 pt-6 text-sm text-paper-muted">
          <p>Built by Sharjeel Sarwar, solo, for PromptWars x TCU.</p>
          <p>Early access — demo build for the 10 Dec 2026 submission.</p>
          <p className="text-xs">Submission: Thu 10 Dec 2026, 16:30 PKT · Demo date: Mon 7 Dec 2026</p>
        </div>
      </Reveal>
    </footer>
  );
}
