// Intro timing rules — the intro must be short enough to feel premium
// (never a loading screen) and long enough to read (roll → settle → split).
// Run: node --test src/lib/intro.test.ts

import test from "node:test";
import assert from "node:assert/strict";
import {
  INTRO_ROLL_MS,
  INTRO_SETTLE_MS,
  INTRO_SPLIT_MS,
  INTRO_TOTAL_MS,
  shouldShowIntro,
} from "./intro.ts";

test("intro total is 1.4–1.8s (roll + settle + split)", () => {
  assert.equal(INTRO_TOTAL_MS, INTRO_ROLL_MS + INTRO_SETTLE_MS + INTRO_SPLIT_MS);
  assert.ok(INTRO_TOTAL_MS >= 1400, `total ${INTRO_TOTAL_MS}ms is under 1.4s`);
  assert.ok(INTRO_TOTAL_MS <= 1800, `total ${INTRO_TOTAL_MS}ms is over 1.8s`);
});

test("phases are ordered and each is long enough to read", () => {
  assert.ok(INTRO_ROLL_MS >= 500, "roll must be visible, not a flash");
  assert.ok(INTRO_SETTLE_MS >= 150, "settle must let the pill land");
  assert.ok(INTRO_SPLIT_MS >= 300, "split must read as a split, not a cut");
  assert.ok(INTRO_ROLL_MS > INTRO_SPLIT_MS, "roll is the long beat, split is the quick exit");
});

test("reduced motion disables the intro entirely", () => {
  assert.equal(shouldShowIntro(true), false);
  assert.equal(shouldShowIntro(false), true);
});
