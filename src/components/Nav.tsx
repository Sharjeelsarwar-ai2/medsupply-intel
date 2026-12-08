import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Cross } from "lucide-react";
import { EASE } from "./motion";

// Section links live in the floating pill side nav (SideNav) on desktop;
// the top bar keeps only the logo, the demo meta, and the primary CTA.
// The bar is a floating glass pill, not a full-width strip: fixed,
// inset from the viewport edges, rounded-full, white at 70% over a
// heavy backdrop blur, so the green hero shows through it frosted.
// It eases in on load, and gains a deeper shadow once the page
// scrolls — a small premium cue that the page has depth.
export default function Nav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={{ y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: EASE }}
      className={`fixed inset-x-4 top-4 z-50 mx-auto max-w-6xl rounded-full border border-white/60 bg-white/70 backdrop-blur-xl transition-shadow duration-300 ${
        scrolled
          ? "shadow-[0_18px_44px_-12px_rgb(19_26_12/0.38)]"
          : "shadow-[0_10px_30px_-10px_rgb(19_26_12/0.28)]"
      }`}
    >
      <div className="flex h-16 items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
        <a
          href="#top"
          className="flex shrink-0 items-center gap-2 sm:gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green-deep"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-green-deep text-white shadow-[0_6px_16px_-6px_rgb(39_106_24/0.5)] sm:h-9 sm:w-9">
            <Cross className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.75} aria-hidden="true" />
          </span>
          <span className="font-display text-sm font-extrabold tracking-wide sm:text-lg">
            MEDSUPPLY <span className="text-green-deep">INTEL</span>
          </span>
        </a>

        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden text-[11px] font-semibold text-paper-muted lg:inline">
            DEMO · 7 DEC 2026
          </span>
          <a href="#live-board" className="btn btn-primary px-3 py-2 text-xs sm:px-4 sm:text-sm">
            See the live board
          </a>
        </div>
      </div>
    </motion.header>
  );
}
