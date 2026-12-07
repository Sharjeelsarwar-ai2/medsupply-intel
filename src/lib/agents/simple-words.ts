// "In simple words" — MedSupply Intel (PromptWars x TCU).
// A deterministic plain-language explanation of one agent run, built
// ONLY from the structured tool results already in the run's trace
// (plus, for Intake, the UNDERSTOOD / COULD NOT PARSE lines the agent
// was instructed to write in its answer). No new LLM calls, no
// re-prompting, no invented numbers: every figure comes from a tool
// payload, and every sentence is assembled from fixed templates.
//
// One wrinkle: the trace truncates tool-result text at 600 characters,
// and an escalation_draft payload runs to ~627. When a tool-result
// will not parse, the payload is recovered by replaying the exact same
// pure logic function (logic.ts) with the exact args the agent passed
// in its tool call — same function, same inputs, same date — so the
// recovered payload is the one the tool returned. The trace JSON is
// always tried first; replay is only the fallback.
//
// This file ADDS a UI explainer. It does not change agent logic,
// prompts, tools, or run behaviour.

import { facilityName, medicineName } from "../data-source.ts";
import {
  draftEscalation,
  draftOrder,
  forecastLookup,
  rankTransfers,
  searchSurplus,
  type EscalationDraft,
  type ForecastSummary,
  type OrderDraft,
  type SurplusRow,
  type TransferPlan,
} from "./logic.ts";
import type { AgentId, AgentRunResult, TraceStep } from "./crew.ts";

// ---------------------------------------------------------------------------
// Small text helpers
// ---------------------------------------------------------------------------

/** Strip the markdown emphasis the model writes (**bold**, *italic*). */
const stripMd = (text: string) =>
  text.replace(/\*\*([^*]+)\*\*/g, "$1").replace(/(^|[^*])\*([^*]+)\*/g, "$1$2");

const oneLine = (text: string) => stripMd(text).replace(/\s+/g, " ").trim();

const cap = (s: string, max: number) =>
  s.length > max ? s.slice(0, max).trimEnd() + "…" : s;

// ---------------------------------------------------------------------------
// Trace pairing — each tool-result belongs to the tool-call before it
// ---------------------------------------------------------------------------

interface ToolPair {
  name: string;
  args: Record<string, unknown>;
  resultText: string;
}

/** Pair each tool-result with the tool-call it answers. Calls and
    results are zipped per tool name, in order — NOT by assuming the
    trace strictly alternates call, result, call, result. The agent
    can batch several calls in one message (the Coordinator does:
    three transfer_planner calls, then three order_draft calls, then
    two escalation_draft calls), which puts consecutive tool-call
    steps before their results; a "last call wins" pairing would
    attach the wrong args to a result and drop whole shortages. */
function pairToolCalls(trace: TraceStep[]): ToolPair[] {
  const calls = new Map<string, { args: Record<string, unknown> }[]>();
  const results = new Map<string, string[]>();
  const parseArgs = (text: string): Record<string, unknown> => {
    try {
      const parsed: unknown = JSON.parse(text);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // Unparseable args — the pair keeps empty args and can still be
      // explained from its payload, where the payload carries names.
    }
    return {};
  };
  for (const step of trace) {
    if (step.kind === "tool-call") {
      const name = step.label.replace(/^Tool call:\s*/, "").trim();
      const list = calls.get(name) ?? [];
      list.push({ args: parseArgs(step.text) });
      calls.set(name, list);
    } else if (step.kind === "tool-result") {
      const name = step.label.replace(/^Tool result:\s*/, "").trim();
      const list = results.get(name) ?? [];
      list.push(step.text);
      results.set(name, list);
    }
  }
  const pairs: ToolPair[] = [];
  for (const [name, list] of calls) {
    const res = results.get(name) ?? [];
    list.forEach((c, i) => {
      if (i < res.length) pairs.push({ name, args: c.args, resultText: res[i] });
    });
  }
  // Results with no matching call (a call step lost or batched oddly)
  // still carry their payload, which names its own facility and drug.
  for (const [name, list] of results) {
    const called = calls.get(name)?.length ?? 0;
    for (let i = called; i < list.length; i++) {
      pairs.push({ name, args: {}, resultText: list[i] });
    }
  }
  return pairs;
}

function strArg(args: Record<string, unknown>, key: string): string | null {
  const v = args[key];
  return typeof v === "string" ? v : null;
}

// ---------------------------------------------------------------------------
// Payload recovery — trace JSON first, exact replay when truncated
// ---------------------------------------------------------------------------

function payloadFor(pair: ToolPair, asOf: Date): unknown {
  try {
    return JSON.parse(pair.resultText) as unknown;
  } catch {
    // Cut off by the trace's 600-character truncation — replay.
  }
  const fid = strArg(pair.args, "facilityId");
  const mid = strArg(pair.args, "medicineId");
  switch (pair.name) {
    case "forecast_lookup":
      return fid && mid ? (forecastLookup(fid, mid, asOf) ?? { found: false }) : null;
    case "surplus_search":
      return mid ? searchSurplus(mid, asOf) : null;
    case "transfer_planner":
      return fid && mid ? (rankTransfers(fid, mid, asOf) ?? { found: false }) : null;
    case "order_draft":
      return fid && mid ? (draftOrder(fid, mid, asOf) ?? { found: false }) : null;
    case "escalation_draft":
      return fid && mid ? (draftEscalation(fid, mid, asOf) ?? { found: false }) : null;
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Shape guards — a payload we cannot recognise is skipped, never guessed
// ---------------------------------------------------------------------------

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function asTransferPlan(v: unknown): TransferPlan | null {
  if (
    !isRecord(v) ||
    !Array.isArray(v.options) ||
    typeof v.medicineName !== "string" ||
    typeof v.shortageFacilityName !== "string" ||
    typeof v.neededUnits !== "number" ||
    typeof v.covered !== "boolean" ||
    typeof v.totalUnits !== "number"
  ) {
    return null;
  }
  return v as unknown as TransferPlan;
}

function asOrderDraft(v: unknown): OrderDraft | null {
  if (
    !isRecord(v) ||
    typeof v.quantity !== "number" ||
    typeof v.medicineName !== "string" ||
    typeof v.facilityName !== "string" ||
    typeof v.orderByLabel !== "string" ||
    typeof v.coverDaysAfter !== "number"
  ) {
    return null;
  }
  return v as unknown as OrderDraft;
}

function asEscalationDraft(v: unknown): EscalationDraft | null {
  if (!isRecord(v) || typeof v.escalated !== "boolean") return null;
  return v as unknown as EscalationDraft;
}

function asForecastSummary(v: unknown): ForecastSummary | null {
  if (
    !isRecord(v) ||
    typeof v.facilityName !== "string" ||
    typeof v.medicineName !== "string" ||
    typeof v.stock !== "number" ||
    typeof v.daysOfCover !== "number"
  ) {
    return null;
  }
  return v as unknown as ForecastSummary;
}

// ---------------------------------------------------------------------------
// Per-agent sentence builders
// ---------------------------------------------------------------------------

function matcherLines(pairs: ToolPair[], asOf: Date): string[] {
  const lines: string[] = [];
  for (const pair of pairs) {
    if (pair.name !== "transfer_planner") continue;
    const plan = asTransferPlan(payloadFor(pair, asOf));
    if (!plan) continue;
    if (plan.options.length === 0) {
      lines.push(
        `No transfer is possible for ${plan.medicineName} at ${plan.shortageFacilityName} — no other facility can spare any.`,
      );
    } else if (plan.covered) {
      const best = plan.options[0];
      lines.push(
        `${plan.shortageFacilityName} needs ${plan.neededUnits} ${plan.medicineName}. ` +
          `${best.donorName} has spare stock, about ${Math.round(best.km)} km away, so it can be moved there.`,
      );
    } else {
      const best = plan.options[0];
      lines.push(
        `${best.donorName} can send ${plan.totalUnits} of the ${plan.neededUnits} ` +
          `${plan.medicineName} ${plan.shortageFacilityName} needs — not enough on its own.`,
      );
    }
  }
  return lines;
}

function purchaseLines(pairs: ToolPair[], asOf: Date): string[] {
  const lines: string[] = [];
  for (const pair of pairs) {
    if (pair.name !== "order_draft") continue;
    const order = asOrderDraft(payloadFor(pair, asOf));
    if (!order) continue;
    const when = order.orderByLabel === "Order now" ? "now" : order.orderByLabel;
    const cover = Number.isFinite(order.coverDaysAfter)
      ? `that covers ${Math.round(order.coverDaysAfter)} days`
      : "that tops the stock up";
    lines.push(
      `Order ${order.quantity} ${order.medicineName} for ${order.facilityName} ${when} — ${cover}.`,
    );
  }
  return lines;
}

interface CoordinatorGroup {
  facilityId: string;
  medicineId: string;
  plan: TransferPlan | null;
  escalation: EscalationDraft | null;
}

function coordinatorLines(pairs: ToolPair[], asOf: Date): string[] {
  const groups = new Map<string, CoordinatorGroup>();
  for (const pair of pairs) {
    const fid = strArg(pair.args, "facilityId");
    const mid = strArg(pair.args, "medicineId");
    if (!fid || !mid) continue;
    const key = `${fid}::${mid}`;
    let g = groups.get(key);
    if (!g) {
      g = { facilityId: fid, medicineId: mid, plan: null, escalation: null };
      groups.set(key, g);
    }
    const payload = payloadFor(pair, asOf);
    if (pair.name === "transfer_planner") g.plan = asTransferPlan(payload);
    else if (pair.name === "escalation_draft") g.escalation = asEscalationDraft(payload);
  }
  const lines: string[] = [];
  for (const g of groups.values()) {
    const facility = facilityName(g.facilityId);
    const medicine = medicineName(g.medicineId);
    if (g.escalation) {
      if (g.escalation.escalated) {
        lines.push(
          `${medicine} at ${facility}: escalated to the district health office — ` +
            `no transfer exists and an order cannot arrive before it runs out.`,
        );
      } else if (g.plan && g.plan.options.length > 0) {
        lines.push(
          `No escalation needed for ${medicine} at ${facility} — a transfer covers it.`,
        );
      } else {
        lines.push(
          `No escalation needed for ${medicine} at ${facility} — an order placed now arrives in time.`,
        );
      }
    } else if (g.plan) {
      if (g.plan.covered) {
        lines.push(
          `No escalation needed for ${medicine} at ${facility} — a transfer covers it.`,
        );
      } else {
        lines.push(
          `${medicine} at ${facility} still needs escalation — no transfer exists.`,
        );
      }
    }
  }
  return lines;
}

/** Text after a header keyword, up to the next header (or the end). */
function sectionText(text: string, header: string, nextHeaders: string[]): string {
  const idx = text.toUpperCase().indexOf(header);
  if (idx === -1) return "";
  let rest = text.slice(idx + header.length);
  for (const h of nextHeaders) {
    const cut = rest.toUpperCase().indexOf(h);
    if (cut !== -1) rest = rest.slice(0, cut);
  }
  return rest.replace(/^[:\-–—\s]+/, "").replace(/[:\-–—\s]+$/, "").trim();
}

function intakeLines(
  result: AgentRunResult,
  pairs: ToolPair[],
  asOf: Date,
): string[] {
  // First: the UNDERSTOOD / COULD NOT PARSE lines the agent was
  // instructed to write in its answer — its own structured output.
  const answer = result.trace.find((s) => s.kind === "answer");
  if (answer) {
    const text = oneLine(answer.text);
    const lines: string[] = [];
    const understood = sectionText(text, "UNDERSTOOD", ["COULD NOT PARSE"]);
    if (understood) lines.push(`Understood: ${cap(understood, 280)}`);
    const notParsed = sectionText(text, "COULD NOT PARSE", []);
    if (notParsed && !/^(nothing|none|—|-)\.?$/i.test(notParsed)) {
      lines.push(`Could not work out: ${cap(notParsed, 280)}`);
    }
    if (lines.length > 0) return lines;
  }
  // No usable answer sections — explain from the tool results instead.
  const lines: string[] = [];
  for (const pair of pairs) {
    const fid = strArg(pair.args, "facilityId");
    const mid = strArg(pair.args, "medicineId");
    if (pair.name === "forecast_lookup" && fid && mid) {
      const payload = payloadFor(pair, asOf);
      if (isRecord(payload) && payload.found === false) {
        lines.push(`${medicineName(mid)} is not stocked at ${facilityName(fid)}.`);
      } else {
        const f = asForecastSummary(payload);
        if (f) {
          lines.push(
            f.daysOfCover <= 0
              ? `${f.facilityName} is out of ${f.medicineName} — no stock left.`
              : `${f.facilityName} has ${f.stock} ${f.medicineName} — ${Math.round(f.daysOfCover)} days of cover.`,
          );
        }
      }
    } else if (pair.name === "surplus_search" && mid) {
      const rows: unknown = payloadFor(pair, asOf);
      if (Array.isArray(rows)) {
        if (rows.length === 0) {
          lines.push(`No spare ${medicineName(mid)} anywhere.`);
        } else {
          const first = rows[0] as SurplusRow;
          lines.push(
            `${first.facilityName} has ${first.surplusUnits} spare ${medicineName(mid)}.`,
          );
        }
      }
    }
  }
  return lines;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Plain-language lines explaining one agent run. Returns [] when the
    run has no structured result to explain — the caller then falls
    back to a one-line restatement of the answer. */
export function simpleWordsLines(
  agentId: AgentId,
  result: AgentRunResult,
  asOf: Date,
): string[] {
  const pairs = pairToolCalls(result.trace);
  switch (agentId) {
    case "matcher":
      return matcherLines(pairs, asOf);
    case "purchase":
      return purchaseLines(pairs, asOf);
    case "coordinator":
      return coordinatorLines(pairs, asOf);
    case "intake":
      return intakeLines(result, pairs, asOf);
  }
  return [];
}

/** Fallback when a run has no structured result to explain: a one-line
    plain restatement of the agent's answer, markdown markers stripped. */
export function fallbackSimpleWords(answerText: string): string {
  return cap(oneLine(answerText), 240);
}
