import type { ReactNode } from "react";
import { Reveal } from "./motion";

/**
 * Section heading. Sentence case, no letter-spaced uppercase kicker
 * above it (kickers are an AI-slop marker). The heading fades up
 * once as its section scrolls into view — one motion moment per
 * section, never everything at once.
 */
export function SectionHead({ title, sub }: { title: ReactNode; sub?: string }) {
  return (
    <Reveal>
      <h2 className="max-w-3xl font-display text-3xl font-extrabold tracking-[-0.02em] text-balance sm:text-5xl sm:leading-[1.05]">
        {title}
      </h2>
      {sub ? <p className="mt-4 max-w-2xl text-base leading-relaxed text-paper-muted sm:text-lg">{sub}</p> : null}
    </Reveal>
  );
}
