// "In simple words" tests — MedSupply Intel (PromptWars x TCU).
// Run: node --test src/lib/agents/simple-words.test.ts
// (Node 24 runs .ts directly; modules use only erasable types.)
//
// What is tested: the deterministic explainer that turns a run's
// structured tool results into plain-language lines. Payloads come
// from the real logic functions (so the shapes are the true ones),
// except the partial-coverage plan, which has no case in the seed
// data and is hand-built to the TransferPlan shape. No test asserts
// anything a real agent did not produce — the trace inputs here are
// synthetic stand-ins for the trace shape crew.ts produces.

import test from "node:test";
import assert from "node:assert/strict";
import { draftEscalation, draftOrder, rankTransfers } from "./logic.ts";
import { fallbackSimpleWords, simpleWordsLines } from "./simple-words.ts";
import type { AgentRunResult, TraceStep } from "./crew.ts";

const AS_OF = new Date("2026-12-07T00:00:00");

function traceFor(
  calls: { name: string; args: Record<string, unknown>; result: unknown }[],
  answer = "",
): TraceStep[] {
  const steps: TraceStep[] = [];
  for (const c of calls) {
    steps.push({
      kind: "tool-call",
      label: `Tool call: ${c.name}`,
      text: JSON.stringify(c.args),
    });
    steps.push({
      kind: "tool-result",
      label: `Tool result: ${c.name}`,
      text: typeof c.result === "string" ? c.result : JSON.stringify(c.result),
    });
  }
  if (answer) steps.push({ kind: "answer", label: "Answer", text: answer });
  return steps;
}

function run(
  agentId: AgentRunResult["agentId"],
  trace: TraceStep[],
): string[] {
  return simpleWordsLines(agentId, { agentId, trace, answer: "" }, AS_OF);
}

test("matcher: covered transfer — Gojra paracetamol from Faisalabad, ~48 km", () => {
  const plan = rankTransfers("gojra-phc", "paracetamol", AS_OF)!;
  const lines = run(
    "matcher",
    traceFor([
      {
        name: "transfer_planner",
        args: { facilityId: "gojra-phc", medicineId: "paracetamol" },
        result: plan,
      },
    ]),
  );
  assert.deepEqual(lines, [
    "Gojra Primary Health Centre needs 675 Paracetamol 500mg. " +
      "Faisalabad DHQ Hospital has spare stock, about 48 km away, so it can be moved there.",
  ]);
});

test("matcher: no transfer — Samundri ORS has no spare stock anywhere", () => {
  const plan = rankTransfers("samundri-rhc", "ors", AS_OF)!;
  const lines = run(
    "matcher",
    traceFor([
      {
        name: "transfer_planner",
        args: { facilityId: "samundri-rhc", medicineId: "ors" },
        result: plan,
      },
    ]),
  );
  assert.deepEqual(lines, [
    "No transfer is possible for Oral Rehydration Salts at Samundri Rural Health Centre — no other facility can spare any.",
  ]);
});

test("matcher: partial cover — donor can send some, but not enough", () => {
  const partial = {
    shortageFacilityId: "gojra-phc",
    shortageFacilityName: "Gojra Primary Health Centre",
    medicineId: "paracetamol",
    medicineName: "Paracetamol 500mg",
    daysOfCover: 4,
    shortageDate: "2026-12-11",
    neededUnits: 675,
    options: [
      {
        donorFacilityId: "faisalabad-dhq",
        donorName: "Faisalabad DHQ Hospital",
        units: 300,
        km: 48.4,
        daysToExpiry: 45,
        batch: "PCM-2388",
        reason: "Nearest spare stock.",
      },
    ],
    totalUnits: 300,
    covered: false,
  };
  const lines = run(
    "matcher",
    traceFor([
      {
        name: "transfer_planner",
        args: { facilityId: "gojra-phc", medicineId: "paracetamol" },
        result: partial,
      },
    ]),
  );
  assert.deepEqual(lines, [
    "Faisalabad DHQ Hospital can send 300 of the 675 Paracetamol 500mg " +
      "Gojra Primary Health Centre needs — not enough on its own.",
  ]);
});

test("purchase: order lines carry quantity, deadline and days of cover", () => {
  const gojra = draftOrder("gojra-phc", "paracetamol", AS_OF)!;
  const samundri = draftOrder("samundri-rhc", "ors", AS_OF)!;
  const insulin = draftOrder("lahore-jinnah", "insulin", AS_OF)!;
  const lines = run(
    "purchase",
    traceFor([
      {
        name: "order_draft",
        args: { facilityId: "gojra-phc", medicineId: "paracetamol" },
        result: gojra,
      },
      {
        name: "order_draft",
        args: { facilityId: "samundri-rhc", medicineId: "ors" },
        result: samundri,
      },
      {
        name: "order_draft",
        args: { facilityId: "lahore-jinnah", medicineId: "insulin" },
        result: insulin,
      },
    ]),
  );
  assert.equal(lines.length, 3);
  assert.equal(
    lines[0],
    "Order 675 Paracetamol 500mg for Gojra Primary Health Centre now — that covers 19 days.",
  );
  // Samundri's order-by (5 Dec) is already past on the demo date (7 Dec),
  // so the label is "Order now", not a future date.
  assert.equal(
    lines[1],
    "Order 540 Oral Rehydration Salts for Samundri Rural Health Centre now — that covers 18 days.",
  );
  assert.equal(
    lines[2],
    "Order 100 Insulin (soluble) for Jinnah Hospital Lahore by Tue 8 Dec — that covers 20 days.",
  );
});

test("coordinator: escalated case recovers from a truncated tool result", () => {
  // The real Toba escalation payload is 627 chars; the trace cuts
  // tool results at 600, so the JSON in the trace is broken. The
  // explainer must still produce the line, via exact replay.
  const esc = draftEscalation("toba-dhq", "amoxicillin", AS_OF)!;
  const full = JSON.stringify(esc);
  assert.ok(full.length > 600, `expected >600 chars, got ${full.length}`);
  const truncated = full.slice(0, 600) + "…";
  const lines = run(
    "coordinator",
    traceFor([
      {
        name: "escalation_draft",
        args: { facilityId: "toba-dhq", medicineId: "amoxicillin" },
        result: truncated,
      },
    ]),
  );
  assert.deepEqual(lines, [
    "Amoxicillin 250mg at Toba Tek Singh DHQ Hospital: escalated to the district health office — " +
      "no transfer exists and an order cannot arrive before it runs out.",
  ]);
});

test("coordinator: no escalation when a transfer covers the shortage", () => {
  const esc = draftEscalation("gojra-phc", "paracetamol", AS_OF)!;
  const plan = rankTransfers("gojra-phc", "paracetamol", AS_OF)!;
  const lines = run(
    "coordinator",
    traceFor([
      {
        name: "transfer_planner",
        args: { facilityId: "gojra-phc", medicineId: "paracetamol" },
        result: plan,
      },
      {
        name: "escalation_draft",
        args: { facilityId: "gojra-phc", medicineId: "paracetamol" },
        result: esc,
      },
    ]),
  );
  assert.deepEqual(lines, [
    "No escalation needed for Paracetamol 500mg at Gojra Primary Health Centre — a transfer covers it.",
  ]);
});

test("coordinator: transfer plan with no escalation call still says what is needed", () => {
  const plan = rankTransfers("samundri-rhc", "ors", AS_OF)!;
  const lines = run(
    "coordinator",
    traceFor([
      {
        name: "transfer_planner",
        args: { facilityId: "samundri-rhc", medicineId: "ors" },
        result: plan,
      },
    ]),
  );
  assert.deepEqual(lines, [
    "Oral Rehydration Salts at Samundri Rural Health Centre still needs escalation — no transfer exists.",
  ]);
});

test("intake: UNDERSTOOD / COULD NOT PARSE lines become plain sentences", () => {
  const answer =
    "UNDERSTOOD: Facility: Gojra Primary Health Centre; Drug: Amoxicillin 250mg; " +
    "Urgency: High; Quantity hint: not stated. " +
    "COULD NOT PARSE: Amoxicillin is not stocked at Gojra — the facility has no amoxicillin on record.";
  const lines = run("intake", traceFor([], answer));
  assert.deepEqual(lines, [
    "Understood: Facility: Gojra Primary Health Centre; Drug: Amoxicillin 250mg; Urgency: High; Quantity hint: not stated.",
    "Could not work out: Amoxicillin is not stocked at Gojra — the facility has no amoxicillin on record.",
  ]);
});

test("intake: without usable answer sections, the tool results explain it", () => {
  const lines = run(
    "intake",
    traceFor([
      {
        name: "forecast_lookup",
        args: { facilityId: "gojra-phc", medicineId: "amoxicillin" },
        result: { found: false },
      },
      {
        name: "surplus_search",
        args: { medicineId: "amoxicillin" },
        result: [],
      },
    ]),
  );
  assert.deepEqual(lines, [
    "Amoxicillin 250mg is not stocked at Gojra Primary Health Centre.",
    "No spare Amoxicillin 250mg anywhere.",
  ]);
});

test("fallback: strips markdown markers and caps at one short line", () => {
  assert.equal(
    fallbackSimpleWords("**Best option:** 675 units from *Faisalabad* — covered."),
    "Best option: 675 units from Faisalabad — covered.",
  );
  const long = "word ".repeat(100);
  const capped = fallbackSimpleWords(long);
  assert.ok(capped.length <= 241, `expected ≤241 chars, got ${capped.length}`);
  assert.ok(capped.endsWith("…"));
});

test("coordinator: batched calls — several tool calls in one message, results after", () => {
  // Regression test. The real Coordinator batches its calls (three
  // transfer_planner calls in one message, then three order_draft,
  // then two escalation_draft), so the trace has consecutive
  // tool-call steps before their results. Pairing must zip calls to
  // results per tool, in order — a "last call wins" pairing attaches
  // the wrong args and drops whole shortages (the first version of
  // this helper showed only the ORS line for exactly this reason).
  const amxPlan = rankTransfers("toba-dhq", "amoxicillin", AS_OF)!;
  const orsPlan = rankTransfers("samundri-rhc", "ors", AS_OF)!;
  const gojraPlan = rankTransfers("gojra-phc", "paracetamol", AS_OF)!;
  const amxEsc = draftEscalation("toba-dhq", "amoxicillin", AS_OF)!;
  const orsEsc = draftEscalation("samundri-rhc", "ors", AS_OF)!;
  const gojraOrder = draftOrder("gojra-phc", "paracetamol", AS_OF)!;
  const call = (name: string, args: Record<string, unknown>): TraceStep => ({
    kind: "tool-call",
    label: `Tool call: ${name}`,
    text: JSON.stringify(args),
  });
  const result = (name: string, payload: unknown): TraceStep => ({
    kind: "tool-result",
    label: `Tool result: ${name}`,
    text: JSON.stringify(payload),
  });
  // Both escalation payloads exceed the trace's 600-char truncation.
  const trunc = (s: string) => (s.length > 600 ? s.slice(0, 600) + "…" : s);
  const trace: TraceStep[] = [
    call("transfer_planner", { facilityId: "toba-dhq", medicineId: "amoxicillin" }),
    call("transfer_planner", { facilityId: "samundri-rhc", medicineId: "ors" }),
    call("transfer_planner", { facilityId: "gojra-phc", medicineId: "paracetamol" }),
    result("transfer_planner", amxPlan),
    result("transfer_planner", orsPlan),
    result("transfer_planner", gojraPlan),
    call("order_draft", { facilityId: "toba-dhq", medicineId: "amoxicillin" }),
    call("order_draft", { facilityId: "samundri-rhc", medicineId: "ors" }),
    call("order_draft", { facilityId: "gojra-phc", medicineId: "paracetamol" }),
    result("order_draft", draftOrder("toba-dhq", "amoxicillin", AS_OF)!),
    result("order_draft", draftOrder("samundri-rhc", "ors", AS_OF)!),
    result("order_draft", gojraOrder),
    call("escalation_draft", { facilityId: "toba-dhq", medicineId: "amoxicillin" }),
    call("escalation_draft", { facilityId: "samundri-rhc", medicineId: "ors" }),
    { kind: "tool-result", label: "Tool result: escalation_draft", text: trunc(JSON.stringify(amxEsc)) },
    { kind: "tool-result", label: "Tool result: escalation_draft", text: trunc(JSON.stringify(orsEsc)) },
  ];
  const lines = run("coordinator", trace);
  assert.deepEqual(lines, [
    "Amoxicillin 250mg at Toba Tek Singh DHQ Hospital: escalated to the district health office — " +
      "no transfer exists and an order cannot arrive before it runs out.",
    "Oral Rehydration Salts at Samundri Rural Health Centre: escalated to the district health office — " +
      "no transfer exists and an order cannot arrive before it runs out.",
    "No escalation needed for Paracetamol 500mg at Gojra Primary Health Centre — a transfer covers it.",
  ]);
});

test("empty or unusable traces yield no lines — never a crash, never a guess", () => {
  assert.deepEqual(run("matcher", []), []);
  assert.deepEqual(
    run(
      "matcher",
      traceFor([
        { name: "transfer_planner", args: {}, result: "not json{{{ " },
      ]),
    ),
    [],
  );
  assert.deepEqual(
    run(
      "matcher",
      traceFor([
        { name: "mystery_tool", args: {}, result: { hello: "world" } },
      ]),
    ),
    [],
  );
});
