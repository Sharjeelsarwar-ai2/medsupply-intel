// Support agent — MedSupply Intel (PromptWars x TCU).
// A REAL LangChain agent (Gemini + the existing read-only tools) that
// answers visitors' questions from the loaded dataset, behind the
// floating pill in the lower-right corner. Same stack and honesty
// rules as the crew in crew.ts; no canned replies, no fake answers.
//
// It does NOT touch crew.ts or logic.ts: it reuses createAgentTools
// (read-only subset) and traceFromMessages, with its own system prompt
// and task builder. The support agent never writes, never orders, never
// escalates — it only looks things up and explains them.

import { createAgent } from "langchain";
import type { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { HumanMessage } from "@langchain/core/messages";
import type { StructuredTool } from "@langchain/core/tools";
import { getDataset } from "../data-source.ts";
import type { AgentToolSet } from "./tools.ts";
import { traceFromMessages } from "./crew.ts";

// The support agent only READS. No escalation_draft: it explains, it
// never drafts an escalation or an order on the visitor's behalf.
export const SUPPORT_TOOL_NAMES = [
  "forecast_lookup",
  "surplus_search",
  "transfer_planner",
  "order_draft",
] as const;

/** Tappable starter questions in the chat panel. Each one is a real
    question the agent can answer from the tools — no dead ends. */
export const SUPPORT_STARTERS: string[] = [
  "Which medicine runs out first?",
  "Where can Gojra get paracetamol?",
  "What should we order this week?",
];

export const SUPPORT_SYSTEM_PROMPT =
  `You are the support agent for MedSupply Intel, a demo ` +
  `medicine-supply intelligence board. You answer visitors' questions ` +
  `about the board: which medicines run out first, where spare stock ` +
  `is, what transfers are possible, and what should be ordered.\n\n` +
  `All data is seeded DEMO data — sample facilities, not live, not ` +
  `real stock figures. Never invent a facility, a drug, a supplier, ` +
  `or a number: use your tools for every figure, and say "not in the ` +
  `demo dataset" when a tool returns nothing. Say when you do not ` +
  `know. Supplier is always none — none is on record, never name one.\n\n` +
  `You may also explain what the app itself does — the live board, the ` +
  `deterministic forecast, the agent crew, and the openFDA panel of ` +
  `real U.S. drug shortages — in plain words. Keep every answer short ` +
  `and plain: a few short lines, the key numbers first, no jargon.`;

// The id lists are computed from the LOADED dataset at task-build time
// (Firestore when configured, otherwise the seed) — the same reason as
// in crew.ts: the model must be told the exact ids it will query.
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

/** The visitor's question plus the exact ids from the loaded dataset,
    so the agent calls its tools with real ids and never guesses one. */
export function supportTask(question: string): string {
  return (
    `A visitor to the MedSupply Intel demo board asks:\n\n` +
    `"${question}"\n\n` +
    `Answer from the demo dataset using your tools. Use the exact ids ` +
    `from the lists below when you call a tool — never guess an id:\n` +
    `Facilities in the demo dataset: ${facilityList()}.\n` +
    `Medicines in the demo dataset: ${medicineList()}.`
  );
}

/** The read-only tools bound to the support agent. */
export function supportTools(toolset: AgentToolSet): StructuredTool[] {
  return SUPPORT_TOOL_NAMES.map((name) => toolset.byName[name]).filter(Boolean);
}

/** Build the real LangChain support agent: Gemini model + read-only
    tools, via createAgent. */
export function createSupportAgent(
  model: ChatGoogleGenerativeAI,
  toolset: AgentToolSet,
) {
  return createAgent({
    model,
    tools: supportTools(toolset),
    systemPrompt: SUPPORT_SYSTEM_PROMPT,
  });
}

/** Ask the support agent one question. Returns the agent's final
    answer text. Throws on model/API errors — the UI shows the error
    honestly; it never substitutes a fake answer. Throws too when the
    run produces no final answer at all. */
export async function askSupport(
  model: ChatGoogleGenerativeAI,
  toolset: AgentToolSet,
  question: string,
): Promise<string> {
  const agent = createSupportAgent(model, toolset);
  const result = (await agent.invoke({
    messages: [new HumanMessage(supportTask(question))],
  })) as { messages: Parameters<typeof traceFromMessages>[0] };
  const { answer } = traceFromMessages(result.messages);
  if (!answer.trim()) {
    throw new Error("The support agent returned no answer.");
  }
  return answer;
}
