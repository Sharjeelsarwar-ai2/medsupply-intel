// Agent crew — MedSupply Intel (PromptWars x TCU).
// REAL LangChain agents, not TypeScript modules pretending to be agents:
// each agent is a Gemini chat model with tools bound, run through
// LangChain's agent executor (createAgent, LangGraph). The LLM does the
// reasoning and decides which tools to call; the tools (tools.ts) do the
// maths. The trace shown in the UI is the agent's ACTUAL intermediate
// steps — its reasoning text, its tool calls, and the tool results —
// extracted from the run's message list. Nothing here hand-writes,
// hard-codes, or simulates a trace.
//
// NO FALLBACK AGENT: if no Gemini key is configured, the agents do not
// run at all. getGeminiModel() returns null and the UI shows the honest
// needs-key state. See gemini.ts and components/Agents.tsx.
//
// Framework choice: LangChain.js, not CrewAI. This app is React + Vite +
// TypeScript with no backend; CrewAI is Python-first and would need a
// Python backend server the app does not have. LangChain.js fits the
// existing stack and runs in the browser.

import { createAgent } from "langchain";
import type { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import {
  HumanMessage,
  isAIMessage,
  isToolMessage,
  type BaseMessage,
} from "@langchain/core/messages";
import type { StructuredTool } from "@langchain/core/tools";
import { getDataset } from "../data-source.ts";
import type { AgentToolSet } from "./tools.ts";

export type AgentId = "intake" | "matcher" | "purchase" | "coordinator";

export type TraceKind = "reasoning" | "tool-call" | "tool-result" | "answer";

export interface TraceStep {
  kind: TraceKind;
  label: string;
  text: string;
}

export interface AgentRunResult {
  agentId: AgentId;
  trace: TraceStep[];
  answer: string;
}

export interface AgentDef {
  id: AgentId;
  name: string;
  job: string;
  systemPrompt: string;
  toolNames: string[];
}

// The id lists are computed from the LOADED dataset at task-build time
// (Firestore when configured, otherwise the seed) — not once at module
// load — so the agents are told the exact ids of the data they will
// actually query. See src/lib/data-source.ts.
function facilityList(): string {
  return getDataset()
    .facilities.map((f) => `${f.name} (${f.id})`)
    .join("; ");
}

function medicineList(): string {
  return getDataset()
    .medicines.map((m) => `${m.name} (${m.id})`)
    .join("; ");
}

const SHARED_RULES = `You work for MedSupply Intel, a demo medicine-supply
intelligence board. All data is seeded DEMO data — sample facilities, not
live, not real stock figures. Never invent a facility, a drug, a supplier,
or a number: use your tools for every figure, and say "not in the demo
dataset" when a tool returns nothing. Keep answers short and plain.`;

export const AGENT_DEFS: AgentDef[] = [
  {
    id: "intake",
    name: "Intake Agent",
    job: "Reads a facility worker's free-text message and turns it into a structured stock request — what it understood, and what it could not parse.",
    systemPrompt:
      `${SHARED_RULES}\n\nYou are the Intake Agent. A facility worker writes ` +
      `in plain words (often mixed English and Roman Urdu). Parse the message ` +
      `into a structured stock request: facility, drug, urgency, quantity hint. ` +
      `Use forecast_lookup to check the facility and drug exist in the demo ` +
      `dataset and to see the current stock; use surplus_search when the worker ` +
      `asks whether another facility can send stock. Your final answer must ` +
      `state, in short lines: UNDERSTOOD (facility, drug, urgency, quantity ` +
      `hint — or "not stated" for each missing piece) and COULD NOT PARSE ` +
      `(anything you could not match to the demo dataset). Never guess a ` +
      `facility or drug name that is not in the dataset.`,
    toolNames: ["forecast_lookup", "surplus_search"],
  },
  {
    id: "matcher",
    name: "Matcher Agent",
    job: "For every critical shortage, searches spare stock across facilities and ranks transfer options by distance, urgency, and expiry.",
    systemPrompt:
      `${SHARED_RULES}\n\nYou are the Matcher Agent. For each critical shortage ` +
      `in the task, call transfer_planner once per shortage and report the ` +
      `ranked plan: donor facility, units, distance, expiry, and the reason ` +
      `the tool gives. If a shortage has no transfer options, say so plainly ` +
      `— do not invent a donor. Your final answer is one short block per ` +
      `shortage: the best option (or "no transfer possible") and why.`,
    toolNames: ["transfer_planner"],
  },
  {
    id: "purchase",
    name: "Purchase Agent",
    job: "Drafts purchase orders — drug, quantity, the days of cover the order buys, and the order-by deadline, with the maths shown.",
    systemPrompt:
      `${SHARED_RULES}\n\nYou are the Purchase Agent. For each row in the task ` +
      `that needs ordering, call order_draft once per row and report the draft: ` +
      `drug, quantity, days of cover the order buys, order-by deadline, and the ` +
      `maths the tool gives. Supplier is always none — none is on record, ` +
      `never name one. Your final answer is one short line per order.`,
    toolNames: ["order_draft"],
  },
  {
    id: "coordinator",
    name: "Coordinator Agent",
    job: "Watches critical stockouts nothing else can fix and drafts an escalation message to the district health office.",
    systemPrompt:
      `${SHARED_RULES}\n\nYou are the Coordinator Agent. For each critical ` +
      `shortage in the task, check it with transfer_planner and order_draft: ` +
      `a shortage needs escalation only when no transfer is possible AND an ` +
      `order cannot arrive before the shortage date. For each one that needs ` +
      `it, call escalation_draft and report the draft. For the rest, say in ` +
      `one line why it does not need escalation. Never escalate a problem ` +
      `that has a fix, and never send anything — drafting only.`,
    toolNames: ["transfer_planner", "order_draft", "escalation_draft"],
  },
];

export function agentDef(id: AgentId): AgentDef {
  return AGENT_DEFS.find((d) => d.id === id)!;
}

/** The real LangChain tools bound to one agent definition. */
export function toolsForAgent(def: AgentDef, toolset: AgentToolSet): StructuredTool[] {
  return def.toolNames.map((name) => toolset.byName[name]).filter(Boolean);
}

/** Build a real LangChain agent: Gemini model + tools, via createAgent. */
export function createAgentInstance(
  def: AgentDef,
  model: ChatGoogleGenerativeAI,
  toolset: AgentToolSet,
) {
  return createAgent({
    model,
    tools: toolsForAgent(def, toolset),
    systemPrompt: def.systemPrompt,
  });
}

// ---------------------------------------------------------------------------
// Trace extraction — from the REAL run's messages, nothing hand-written.
// ---------------------------------------------------------------------------

function truncate(text: string, max = 600): string {
  return text.length > max ? text.slice(0, max) + "…" : text;
}

/** Turn a run's message list into trace steps: the agent's reasoning
    text, each tool call, each tool result, and the final answer. */
export function traceFromMessages(messages: BaseMessage[]): {
  trace: TraceStep[];
  answer: string;
} {
  const trace: TraceStep[] = [];
  let answer = "";
  // messages[0] is the human task — not part of the trace.
  for (const msg of messages.slice(1)) {
    if (isAIMessage(msg)) {
      const text = typeof msg.content === "string" ? msg.content.trim() : "";
      if (text) {
        trace.push({ kind: "reasoning", label: "Reasoning", text: truncate(text) });
      }
      for (const call of msg.tool_calls ?? []) {
        trace.push({
          kind: "tool-call",
          label: `Tool call: ${call.name}`,
          text: truncate(JSON.stringify(call.args ?? {})),
        });
      }
      if (text) answer = text;
    } else if (isToolMessage(msg)) {
      const text = typeof msg.content === "string" ? msg.content : JSON.stringify(msg.content);
      trace.push({
        kind: "tool-result",
        label: `Tool result: ${msg.name ?? "tool"}`,
        text: truncate(text),
      });
    }
  }
  // The final answer is the last reasoning step, if there is one.
  if (answer) {
    trace.push({ kind: "answer", label: "Answer", text: truncate(answer, 1200) });
  }
  return { trace, answer };
}

/** Run one real agent on one task. Throws on model/API errors — the UI
    shows the error honestly; it never substitutes a fake trace. */
export async function runAgent(
  def: AgentDef,
  model: ChatGoogleGenerativeAI,
  toolset: AgentToolSet,
  task: string,
): Promise<AgentRunResult> {
  const agent = createAgentInstance(def, model, toolset);
  const result = (await agent.invoke({
    messages: [new HumanMessage(task)],
  })) as { messages: BaseMessage[] };
  const { trace, answer } = traceFromMessages(result.messages);
  return { agentId: def.id, trace, answer };
}

// ---------------------------------------------------------------------------
// Task builders — the work lists each agent is given (from the forecast).
// ---------------------------------------------------------------------------

export function intakeTask(text: string): string {
  return (
    `Parse this message from a facility worker into a structured stock request:\n\n` +
    `"${text}"\n\n` +
    `Facilities in the demo dataset: ${facilityList()}.\n` +
    `Medicines in the demo dataset: ${medicineList()}.`
  );
}

export function matcherTask(critical: { facility: string; drug: string; daysLeft: string }[]): string {
  const lines = critical
    .map((c) => `- ${c.drug} at ${c.facility}, ${c.daysLeft}`)
    .join("\n");
  return (
    `These are the critical shortages on the demo board:\n${lines}\n\n` +
    `For each one, find and rank the transfer options.\n\n` +
    `Use the exact ids from the lists below when you call transfer_planner — ` +
    `never guess an id:\n` +
    `Facilities in the demo dataset: ${facilityList()}.\n` +
    `Medicines in the demo dataset: ${medicineList()}.`
  );
}

export function purchaseTask(
  orders: { facility: string; drug: string; qty: number }[],
): string {
  const lines = orders
    .map((o) => `- ${o.drug} at ${o.facility} — ${o.qty} units to order`)
    .join("\n");
  return (
    `These rows need ordering:\n${lines}\n\n` +
    `Draft the order for each one.\n\n` +
    `Use the exact ids from the lists below when you call order_draft — ` +
    `never guess an id:\n` +
    `Facilities in the demo dataset: ${facilityList()}.\n` +
    `Medicines in the demo dataset: ${medicineList()}.`
  );
}

export function coordinatorTask(
  critical: { facility: string; drug: string; daysLeft: string }[],
): string {
  const lines = critical
    .map((c) => `- ${c.drug} at ${c.facility}, ${c.daysLeft}`)
    .join("\n");
  return (
    `These are the critical shortages on the demo board:\n${lines}\n\n` +
    `Check each one: escalate only the ones nothing else can fix.\n\n` +
    `Use the exact ids from the lists below when you call your tools — ` +
    `never guess an id:\n` +
    `Facilities in the demo dataset: ${facilityList()}.\n` +
    `Medicines in the demo dataset: ${medicineList()}.`
  );
}
