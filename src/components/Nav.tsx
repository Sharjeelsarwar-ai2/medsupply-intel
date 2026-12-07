import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { Cross } from "lucide-react";
import { EASE } from "./motion";

// Section links live in the floating pill side nav (SideNav) on desktop;
// the top bar keeps only the logo, the demo meta, and the primary CTA.
// The bar eases in on load, and gains a deeper shadow once the page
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
      className={`sticky top-0 z-50 border-b border-paper-ink/10 bg-white transition-shadow duration-300 ${
        scrolled
          ? "shadow-[0_10px_28px_-12px_rgb(19_26_12/0.22)]"
          : "shadow-[0_1px_2px_rgb(19_26_12/0.05)]"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <a
          href="#top"
          className="flex shrink-0 items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-green-deep"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-deep text-white shadow-[0_6px_16px_-6px_rgb(39_106_24/0.5)]">
            <Cross className="h-5 w-5" strokeWidth={2.75} aria-hidden="true" />
          </span>
          <span className="font-display text-base font-extrabold tracking-wide sm:text-lg">
            MEDSUPPLY <span className="text-green-deep">INTEL</span>
          </span>
        </a>

        <div className="flex shrink-0 items-center gap-3">
          <span className="hidden text-[11px] font-semibold text-paper-muted lg:inline">
            DEMO · 7 DEC 2026
          </span>
          <a href="#live-board" className="btn btn-primary px-4 py-2 text-sm">
            See the live board
          </a>
        </div>
      </div>
    </motion.header>
  );
}
