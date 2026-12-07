// MedSupply Intel — animated intro timing (pure helpers, no DOM).
// The intro is one short story in three beats: the capsule pill rolls
// in from the left, settles in the centre, then splits in half and the
// overlay lifts to reveal the app. Total ~1.45s — premium, not gimmicky.
// The app (dataset load, openFDA fetch, first paint) runs underneath
// the whole time; the overlay is purely visual and unmounts after the
// split. Reduced motion shows NO intro at all.
//
// Run: node --test src/lib/intro.test.ts

/** Roll: pill travels from off-screen left to centre, rotating. */
export const INTRO_ROLL_MS = 800;
/** Settle: pill sits in the centre, wordmark fades in. */
export const INTRO_SETTLE_MS = 200;
/** Split: the two halves slide apart and fade; the overlay lifts with them. */
export const INTRO_SPLIT_MS = 450;
/** Whole intro, roll + settle + split. Must stay inside 1.4–1.8s. */
export const INTRO_TOTAL_MS = INTRO_ROLL_MS + INTRO_SETTLE_MS + INTRO_SPLIT_MS;

/** The intro plays only when the visitor has NOT asked for reduced motion. */
export function shouldShowIntro(prefersReducedMotion: boolean): boolean {
  return !prefersReducedMotion;
}
