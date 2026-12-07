// Agent tools — MedSupply Intel (PromptWars x TCU).
// Thin LangChain wrappers around the pure logic in logic.ts.
// The TOOLS are functions; the AGENT (crew.ts) is a real LangChain
// agent on Gemini that decides when to call them.
//
// Run: node --test src/lib/agents/agents.test.ts

import { tool, type StructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import {
  draftEscalation,
  draftOrder,
  forecastLookup,
  rankTransfers,
  searchSurplus,
} from "./logic.ts";

// ---------------------------------------------------------------------------
// LangChain tools — each wraps one pure function above. The agent decides
// when to call them; the tool does the maths, never the LLM.
// ---------------------------------------------------------------------------

export interface AgentToolSet {
  forecastLookup: StructuredTool;
  surplusSearch: StructuredTool;
  transferPlanner: StructuredTool;
  orderDraft: StructuredTool;
  escalationDraft: StructuredTool;
  all: StructuredTool[];
  byName: Record<string, StructuredTool>;
}

/** Build the tool set bound to the demo date. One set per agent run. */
export function createAgentTools(asOf: Date): AgentToolSet {
  const forecastLookupTool = tool(
    async ({ facilityId, medicineId }: { facilityId: string; medicineId: string }) =>
      JSON.stringify(forecastLookup(facilityId, medicineId, asOf) ?? { found: false }),
    {
      name: "forecast_lookup",
      description:
        "Look up the deterministic forecast for one facility–drug: stock on hand, " +
        "daily usage, days of cover, shortage date, risk level, reorder quantity, " +
        "spare (surplus) units, days to expiry. Use this before recommending anything.",
      schema: z.object({
        facilityId: z.string().describe("Facility id, e.g. gojra-phc"),
        medicineId: z.string().describe("Medicine id, e.g. paracetamol"),
      }),
    },
  );

  const surplusSearchTool = tool(
    async ({ medicineId }: { medicineId: string }) =>
      JSON.stringify(searchSurplus(medicineId, asOf)),
    {
      name: "surplus_search",
      description:
        "Find facilities holding genuinely spare stock of one drug — stock above " +
        "reorder point + 30 days of usage. Returns facility, spare units, days to " +
        "expiry, batch. Empty list means no facility can spare this drug.",
      schema: z.object({
        medicineId: z.string().describe("Medicine id, e.g. paracetamol"),
      }),
    },
  );

  const transferPlannerTool = tool(
    async ({ facilityId, medicineId }: { facilityId: string; medicineId: string }) =>
      JSON.stringify(rankTransfers(facilityId, medicineId, asOf) ?? { found: false }),
    {
      name: "transfer_planner",
      description:
        "Rank transfer options for one shortage: nearest spare stock first, then " +
        "earliest expiry first. Returns the ranked options with units, distance " +
        "in km, expiry, and a plain-language reason per option, plus whether the " +
        "shortage is covered. Empty options means no transfer is possible.",
      schema: z.object({
        facilityId: z.string().describe("Facility with the shortage, e.g. gojra-phc"),
        medicineId: z.string().describe("Medicine id, e.g. paracetamol"),
      }),
    },
  );

  const orderDraftTool = tool(
    async ({ facilityId, medicineId }: { facilityId: string; medicineId: string }) =>
      JSON.stringify(draftOrder(facilityId, medicineId, asOf) ?? { found: false }),
    {
      name: "order_draft",
      description:
        "Draft a purchase order for one facility–drug: quantity, days of cover the " +
        "order buys, order-by deadline, and the maths. Supplier is always null — " +
        "none is on record, never invent one.",
      schema: z.object({
        facilityId: z.string().describe("Facility id, e.g. gojra-phc"),
        medicineId: z.string().describe("Medicine id, e.g. paracetamol"),
      }),
    },
  );

  const escalationDraftTool = tool(
    async ({ facilityId, medicineId }: { facilityId: string; medicineId: string }) =>
      JSON.stringify(draftEscalation(facilityId, medicineId, asOf) ?? { found: false }),
    {
      name: "escalation_draft",
      description:
        "Draft an escalation message to the district health office for a critical " +
        "stockout. The tool verifies the case first: it only drafts when there is " +
        "no workable transfer AND an order cannot arrive before the shortage date. " +
        "Otherwise it returns escalated: false.",
      schema: z.object({
        facilityId: z.string().describe("Facility id, e.g. toba-dhq"),
        medicineId: z.string().describe("Medicine id, e.g. amoxicillin"),
      }),
    },
  );

  const all = [
    forecastLookupTool,
    surplusSearchTool,
    transferPlannerTool,
    orderDraftTool,
    escalationDraftTool,
  ];
  return {
    forecastLookup: forecastLookupTool,
    surplusSearch: surplusSearchTool,
    transferPlanner: transferPlannerTool,
    orderDraft: orderDraftTool,
    escalationDraft: escalationDraftTool,
    all,
    byName: Object.fromEntries(all.map((t) => [t.name, t])),
  };
}
