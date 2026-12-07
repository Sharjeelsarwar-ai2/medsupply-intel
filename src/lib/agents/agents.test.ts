// Agent tests — MedSupply Intel (PromptWars x TCU).
// Run: node --test src/lib/agents/agents.test.ts
// (Node 24 runs .ts directly; modules use only erasable types.)
//
// What is tested here: the TOOLS (they wrap the deterministic forecast),
// the transfer ranking, the purchase maths, the escalation rule, agent
// CONSTRUCTION (right tools bound — no network call), the needs-key state,
// and the trace extractor (with synthetic messages, as a unit test of the
// mapper). What is NOT tested: fake agent output. No test asserts a
// reasoning trace that a real agent did not produce.

import test from "node:test";
import assert from "node:assert/strict";
import { AIMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import {
  draftEscalation,
  draftOrder,
  forecastLookup,
  haversineKm,
  rankTransfers,
  resolveFacilityId,
  resolveMedicineId,
  searchSurplus,
} from "./logic.ts";
import { createAgentTools } from "./tools.ts";
import {
  AGENT_DEFS,
  agentDef,
  createAgentInstance,
  toolsForAgent,
  traceFromMessages,
} from "./crew.ts";
import { getGeminiModel, hasGeminiKey } from "./gemini.ts";
import { FACILITIES } from "../../data/seed.ts";

const AS_OF = new Date("2026-12-07T00:00:00");
const tools = createAgentTools(AS_OF);
const gojra = FACILITIES.find((f) => f.id === "gojra-phc")!;
const faisalabad = FACILITIES.find((f) => f.id === "faisalabad-dhq")!;

test("haversine: Gojra to Faisalabad is ~48 km straight-line (seed coordinates)", () => {
  const km = haversineKm(gojra, faisalabad);
  assert.ok(km > 45 && km < 52, `expected ~48 km, got ${km}`);
});

test("tool forecast_lookup: Gojra paracetamol is 4 days of cover, critical", async () => {
  const raw = await tools.forecastLookup.invoke({
    facilityId: "gojra-phc",
    medicineId: "paracetamol",
  });
  const f = JSON.parse(raw as string);
  assert.equal(f.daysOfCover, 4);
  assert.equal(f.risk, "critical");
  assert.equal(f.shortageDate, "2026-12-11");
  assert.equal(f.reorderQty, 675);
});

test("id resolution: names and guessed ids resolve to canonical seed ids", () => {
  // The exact guesses the LLM made in the first real run (8 Dec 2026).
  assert.equal(resolveMedicineId("amoxicillin-250mg"), "amoxicillin");
  assert.equal(resolveMedicineId("paracetamol-500mg"), "paracetamol");
  assert.equal(resolveMedicineId("oral-rehydration-salts"), "ors");
  assert.equal(resolveMedicineId("Oral Rehydration Salts"), "ors");
  assert.equal(resolveMedicineId("insulin-soluble"), "insulin");
  assert.equal(resolveMedicineId("ciprofloxacin-500mg"), "ciprofloxacin");
  assert.equal(resolveFacilityId("toba-tek-singh-dhq"), "toba-dhq");
  assert.equal(resolveFacilityId("Jinnah Hospital Lahore"), "lahore-jinnah");
  assert.equal(resolveFacilityId("jinnah-hospital-lahore"), "lahore-jinnah");
  // Exact ids and unknown values are unchanged.
  assert.equal(resolveMedicineId("paracetamol"), "paracetamol");
  assert.equal(resolveFacilityId("gojra-phc"), "gojra-phc");
  assert.equal(resolveMedicineId("no-such-drug"), null);
  assert.equal(resolveFacilityId("nowhere"), null);
});

test("id resolution: tools accept guessed ids and return the real figures", () => {
  const f = forecastLookup("toba-tek-singh-dhq", "amoxicillin-250mg", AS_OF)!;
  assert.equal(f.daysOfCover, 0);
  assert.equal(f.reorderQty, 462);
  const plan = rankTransfers("gojra-phc", "paracetamol-500mg", AS_OF)!;
  assert.equal(plan.covered, true);
  assert.equal(plan.options[0].units, 675);
  assert.ok(plan.options[0].km > 45 && plan.options[0].km < 52);
  const order = draftOrder("samundri-rhc", "oral-rehydration-salts", AS_OF)!;
  assert.equal(order.quantity, 540);
});

test("tool forecast_lookup: unknown facility–drug returns found: false", async () => {
  const raw = await tools.forecastLookup.invoke({
    facilityId: "nowhere",
    medicineId: "paracetamol",
  });
  assert.equal(JSON.parse(raw as string).found, false);
});

test("tool surplus_search: paracetamol surplus is Faisalabad, 720 units", async () => {
  const raw = await tools.surplusSearch.invoke({ medicineId: "paracetamol" });
  const rows = JSON.parse(raw as string);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].facilityId, "faisalabad-dhq");
  assert.equal(rows[0].surplusUnits, 720);
});

test("tool surplus_search: ORS has no spare stock anywhere (Faisalabad needs its own)", async () => {
  const raw = await tools.surplusSearch.invoke({ medicineId: "ors" });
  assert.deepEqual(JSON.parse(raw as string), []);
});

test("tool transfer_planner: Gojra paracetamol → Faisalabad, 675 units, covered", async () => {
  const raw = await tools.transferPlanner.invoke({
    facilityId: "gojra-phc",
    medicineId: "paracetamol",
  });
  const plan = JSON.parse(raw as string);
  assert.equal(plan.options.length, 1);
  assert.equal(plan.options[0].donorFacilityId, "faisalabad-dhq");
  assert.equal(plan.options[0].units, 675);
  assert.ok(plan.options[0].km > 45 && plan.options[0].km < 52);
  assert.equal(plan.covered, true);
  assert.match(plan.options[0].reason, /Faisalabad DHQ Hospital/);
});

test("tool transfer_planner: Samundri ORS and Toba amoxicillin have no transfer options", async () => {
  const ors = JSON.parse(
    (await tools.transferPlanner.invoke({
      facilityId: "samundri-rhc",
      medicineId: "ors",
    })) as string,
  );
  assert.equal(ors.options.length, 0);
  assert.equal(ors.covered, false);
  const amx = JSON.parse(
    (await tools.transferPlanner.invoke({
      facilityId: "toba-dhq",
      medicineId: "amoxicillin",
    })) as string,
  );
  assert.equal(amx.options.length, 0);
});

test("tool order_draft: Gojra paracetamol — 675 units, 19 days of cover, order now, no supplier", async () => {
  const raw = await tools.orderDraft.invoke({
    facilityId: "gojra-phc",
    medicineId: "paracetamol",
  });
  const d = JSON.parse(raw as string);
  assert.equal(d.quantity, 675);
  assert.equal(d.coverDaysAfter, 19);
  assert.equal(d.orderByLabel, "Order now");
  assert.equal(d.supplier, null);
  assert.match(d.maths, /675 units/);
});

test("escalation: amoxicillin at Toba escalates (no transfer, order too late)", () => {
  const e = draftEscalation("toba-dhq", "amoxicillin", AS_OF)!;
  assert.equal(e.escalated, true);
  assert.match(e.to, /District Health Office/);
  assert.match(e.body, /Toba Tek Singh DHQ Hospital/);
  assert.match(e.body, /Amoxicillin 250mg/);
  assert.equal(e.checks.transferOptions, 0);
  assert.equal(e.checks.orderInTime, false);
});

test("escalation: ORS at Samundri escalates; Gojra paracetamol does not (transfer exists)", () => {
  const ors = draftEscalation("samundri-rhc", "ors", AS_OF)!;
  assert.equal(ors.escalated, true);
  const gojraP = draftEscalation("gojra-phc", "paracetamol", AS_OF)!;
  assert.equal(gojraP.escalated, false);
  assert.match(gojraP.body, /No escalation needed/);
});

test("agent construction: each agent binds exactly its declared tools", () => {
  const dummy = new ChatGoogleGenerativeAI({
    model: "gemini-3.5-flash-lite",
    apiKey: "dummy-key-for-construction-test",
    temperature: 0,
  });
  const expected: Record<string, string[]> = {
    intake: ["forecast_lookup", "surplus_search"],
    matcher: ["transfer_planner"],
    purchase: ["order_draft"],
    coordinator: ["transfer_planner", "order_draft", "escalation_draft"],
  };
  for (const def of AGENT_DEFS) {
    const bound = toolsForAgent(def, tools).map((t) => t.name);
    assert.deepEqual(bound, expected[def.id]);
    const agent = createAgentInstance(def, dummy, tools);
    assert.equal(typeof agent.invoke, "function");
    assert.equal(typeof agent.stream, "function");
  }
  assert.equal(agentDef("matcher").name, "Matcher Agent");
});

test("needs-key state: no Gemini key configured in this environment", () => {
  delete process.env.VITE_GEMINI_API_KEY;
  assert.equal(hasGeminiKey(), false);
  assert.equal(getGeminiModel(), null);
});

test("trace extractor: maps real run messages to reasoning / tool-call / tool-result / answer steps", () => {
  const messages = [
    new HumanMessage("Find a transfer for paracetamol at Gojra."),
    new AIMessage({
      content: "I will check the transfer options.",
      tool_calls: [
        {
          id: "call-1",
          name: "transfer_planner",
          args: { facilityId: "gojra-phc", medicineId: "paracetamol" },
          type: "tool_call",
        },
      ],
    }),
    new ToolMessage({
      content: '{"options":[{"donorName":"Faisalabad DHQ Hospital","units":675}]}',
      tool_call_id: "call-1",
      name: "transfer_planner",
    }),
    new AIMessage("Best option: 675 units from Faisalabad DHQ Hospital."),
  ];
  const { trace, answer } = traceFromMessages(messages);
  assert.deepEqual(
    trace.map((s) => s.kind),
    ["reasoning", "tool-call", "tool-result", "reasoning", "answer"],
  );
  assert.equal(trace[1].label, "Tool call: transfer_planner");
  assert.equal(trace[2].label, "Tool result: transfer_planner");
  assert.match(answer, /Faisalabad DHQ Hospital/);
});
