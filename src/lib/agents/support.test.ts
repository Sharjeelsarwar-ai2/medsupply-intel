// Support agent tests — MedSupply Intel (PromptWars x TCU).
// Run: node --test src/lib/agents/support.test.ts
// (Node 24 runs .ts directly; modules use only erasable types.)
//
// What is tested here: the task builder (question + real dataset ids),
// the read-only tool binding (construction only — no network call),
// the starter questions, and the honesty rules in the system prompt.
// What is NOT tested: a live agent run — askSupport needs a real
// Gemini call, verified instead by the screenshot run (see the
// support-agent-8-dec-* screenshots in the goal files folder).

import test from "node:test";
import assert from "node:assert/strict";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createAgentTools } from "./tools.ts";
import {
  SUPPORT_STARTERS,
  SUPPORT_SYSTEM_PROMPT,
  SUPPORT_TOOL_NAMES,
  createSupportAgent,
  supportTask,
  supportTools,
} from "./support.ts";
import { FACILITIES, MEDICINES } from "../../data/seed.ts";

const AS_OF = new Date("2026-12-07T00:00:00");
const tools = createAgentTools(AS_OF);

test("support task: keeps the question and lists the real dataset ids", () => {
  const task = supportTask("Where can Gojra get paracetamol?");
  assert.ok(task.includes("Where can Gojra get paracetamol?"));
  for (const f of FACILITIES) assert.ok(task.includes(f.id), `missing ${f.id}`);
  for (const m of MEDICINES) assert.ok(task.includes(m.id), `missing ${m.id}`);
});

test("support agent binds exactly the four read-only tools — no escalation", () => {
  assert.deepEqual([...SUPPORT_TOOL_NAMES], [
    "forecast_lookup",
    "surplus_search",
    "transfer_planner",
    "order_draft",
  ]);
  const bound = supportTools(tools).map((t) => t.name);
  assert.deepEqual(bound, [...SUPPORT_TOOL_NAMES]);
  assert.ok(!bound.includes("escalation_draft"));

  const dummy = new ChatGoogleGenerativeAI({
    model: "gemini-3.5-flash-lite",
    apiKey: "dummy-key-for-construction-test",
    temperature: 0,
  });
  const agent = createSupportAgent(dummy, tools);
  assert.equal(typeof agent.invoke, "function");
  assert.equal(typeof agent.stream, "function");
});

test("starter questions: three real questions the tools can answer", () => {
  assert.equal(SUPPORT_STARTERS.length, 3);
  for (const q of SUPPORT_STARTERS) assert.ok(q.trim().length > 0);
  assert.ok(SUPPORT_STARTERS.includes("Where can Gojra get paracetamol?"));
  assert.ok(SUPPORT_STARTERS.includes("Which medicine runs out first?"));
});

test("system prompt: honesty rules — demo data, never invent, no supplier", () => {
  assert.ok(SUPPORT_SYSTEM_PROMPT.includes("DEMO data"));
  assert.ok(SUPPORT_SYSTEM_PROMPT.includes("Never invent"));
  assert.ok(SUPPORT_SYSTEM_PROMPT.includes("not in the demo dataset"));
  assert.ok(SUPPORT_SYSTEM_PROMPT.includes("Supplier is always none"));
});
