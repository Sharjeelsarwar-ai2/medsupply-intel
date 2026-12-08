import { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  LayoutDashboard,
  ListOrdered,
  ShoppingCart,
  Timer,
  type LucideIcon,
} from "lucide-react";
import { EASE } from "./motion";

const ITEMS: { id: string; href: string; label: string; icon: LucideIcon }[] = [
  { id: "live-board", href: "#live-board", label: "Board", icon: LayoutDashboard },
  { id: "expiry", href: "#expiry", label: "Expiry", icon: Timer },
  { id: "buy-now", href: "#buy-now", label: "Buy now", icon: ShoppingCart },
  { id: "how-it-works", href: "#how-it-works", label: "How it works", icon: ListOrdered },
];

/**
 * Slim icon-only pill rail, desktop only (≥1280px).
 * Fixed to the left edge, vertically centred, floating over the page —
 * the hero and every section run full-bleed to the viewport edge, so
 * the rail sits on the green field (and the fields below), not in a
 * white gutter. It only shows at xl because that is where the centred
 * max-w-6xl content leaves a margin wide enough for it: at 1280px the
 * text starts at 84px and the rail ends at 72px, so it never covers
 * a headline. Below 1280px the content reaches the viewport edge and
 * the rail would sit on top of it, so it stays hidden there.
 * Active item is the section currently crossing the middle band of
 * the viewport (IntersectionObserver).
 *
 * Colour (per Sharjeel, 7 Dec — "mix of green and parrot"): a smooth
 * vertical blend from deep green #276a18 at the top to parrot green
 * #4a9624 at the bottom. #4a9624 is the same yellow-green hue family as
 * the suggested #5cb531 / #7ac74f, one step deeper so white icons stay
 * legible: white at 85% opacity on #4a9624 measures 3.12:1 (WCAG 3:1 for
 * icons), while on #5cb531 it fails at 2.27:1. Active item is a solid
 * white chip with a deep-green icon — unmistakable at first glance.
 * Labels show only as tooltips on hover/focus; each link carries an
 * aria-label, so the rail is fully usable without the tooltip.
 */
export default function SideNav() {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const sections = ITEMS.map((i) => document.getElementById(i.id)).filter(
      (el): el is HTMLElement => el !== null,
    );
    if (sections.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      // Only the section crossing the middle band of the viewport is active.
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  return (
    <nav
      aria-label="Sections"
      className="fixed left-4 top-1/2 z-40 hidden -translate-y-1/2 xl:block"
    >
      {/* The rail eases in from the left once the hero has landed.
          The motion is on the <ul>, not the <nav>: Tailwind's
          -translate-y-1/2 lives on the nav, and a motion transform
          there would overwrite it. */}
      <motion.ul
        initial={{ opacity: 0, x: -16 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, delay: 0.7, ease: EASE }}
        className="flex w-14 flex-col items-center gap-1 rounded-full p-1.5 shadow-[0_12px_32px_-8px_rgb(19_26_12/0.35)]"
        style={{
          background: "linear-gradient(to bottom, #276a18 0%, #4a9624 100%)",
        }}
      >
        {ITEMS.map(({ id, href, label, icon: Icon }) => {
          const isActive = active === id;
          return (
            <li key={id}>
              <motion.a
                href={href}
                aria-label={label}
                aria-current={isActive ? "true" : undefined}
                onClick={() => setActive(id)}
                whileHover={{ scale: 1.07 }}
                whileTap={{ scale: 0.93 }}
                transition={{ duration: 0.2 }}
                className={
                  isActive
                    ? "group relative flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#276a18] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    : "group relative flex h-11 w-11 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                }
              >
                <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span
                  aria-hidden="true"
                  className="invisible absolute left-full top-1/2 ml-3 -translate-y-1/2 whitespace-nowrap rounded-full border border-paper-ink/10 bg-white px-3 py-1.5 text-xs font-semibold text-paper-ink opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100 motion-reduce:transition-none"
                >
                  {label}
                </span>
              </motion.a>
            </li>
          );
        })}
      </motion.ul>
    </nav>
  );
}
