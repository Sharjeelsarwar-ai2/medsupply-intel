// Agents section — MedSupply Intel (PromptWars x TCU).
// The agent crew, shown doing real work — or honestly not running.
//
// REAL LangChain agents: each card is a Gemini chat model with tools
// bound (see lib/agents/crew.ts). The trace under each card is the
// agent's ACTUAL intermediate steps from its run — reasoning text,
// tool calls, tool results, final answer. Nothing here is hand-written,
// hard-coded, or simulated.
//
// NO KEY, NO RUN: when no Gemini API key is configured
// (VITE_GEMINI_API_KEY), the agents do not run at all. The section shows
// an honest needs-key state with the exact env var — and no agent output,
// because there is none. Never invent output to fill the gap.

import { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Bot,
  ChevronDown,
  Inbox,
  KeyRound,
  Loader2,
  Megaphone,
  Play,
  ShoppingCart,
  Truck,
  type LucideIcon,
} from "lucide-react";
import { facilityName, medicineName } from "../lib/data-source";
import type { Forecast } from "../lib/forecast";
import { coverLabel, fmtDays } from "./format";
import { SectionHead } from "./ui";
import {
  agentDef,
  coordinatorTask,
  intakeTask,
  matcherTask,
  purchaseTask,
  runAgent,
  type AgentId,
  type AgentRunResult,
  type TraceStep,
} from "../lib/agents/crew";
import { GEMINI_ENV_VAR, getGeminiModel, hasGeminiKey } from "../lib/agents/gemini";
import { fallbackSimpleWords, simpleWordsLines } from "../lib/agents/simple-words";
import { createAgentTools } from "../lib/agents/tools";
import { EASE, Reveal, staggerChild, staggerParent } from "./motion";

const AGENT_ICONS: Record<AgentId, LucideIcon> = {
  intake: Inbox,
  matcher: Truck,
  purchase: ShoppingCart,
  coordinator: Megaphone,
};

type RunStatus = "idle" | "running" | "done" | "error";

interface AgentState {
  status: RunStatus;
  result?: AgentRunResult;
  error?: string;
}

const EMPTY_STATE: AgentState = { status: "idle" };

const TRACE_DOT: Record<TraceStep["kind"], string> = {
  reasoning: "bg-paper-ink/30",
  "tool-call": "bg-green-deep",
  "tool-result": "bg-paper-ink/40",
  answer: "bg-parrot",
};

const TRACE_LABEL: Record<TraceStep["kind"], string> = {
  reasoning: "bg-paper-ink/5 text-paper-muted",
  "tool-call": "bg-green-deep text-white",
  "tool-result": "bg-paper-ink/10 text-paper-ink",
  answer: "bg-green-deep/10 text-green-deep ring-1 ring-green-deep/30",
};

/** The trace as a timeline: a rail, a dot per step, a kind pill.
    Reasoning is sans; tool-result payloads are data, so they stay mono. */
function TraceView({ steps }: { steps: TraceStep[] }) {
  return (
    <ol className="relative mt-5 space-y-4 border-t border-paper-ink/10 pt-5">
      <span aria-hidden="true" className="absolute top-7 bottom-3 left-[7px] w-px bg-paper-ink/10" />
      {steps.map((s, i) => (
        <li key={i} className="relative flex gap-3">
          <span aria-hidden="true" className={`mt-[7px] h-2 w-2 shrink-0 rounded-full ${TRACE_DOT[s.kind]}`} />
          <div className="min-w-0 flex-1">
            <span
              className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${TRACE_LABEL[s.kind]}`}
            >
              {s.label}
            </span>
            <p
              className={`mt-1.5 text-[13px] leading-relaxed break-words ${
                s.kind === "tool-result" ? "font-mono text-xs text-paper-muted" : "text-paper-ink"
              } ${s.kind === "answer" ? "font-semibold" : ""}`}
            >
              {s.text}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/** The model writes its answer with markdown emphasis (**bold**,
    *italic*). The folded trace keeps the raw text; the visible
    conclusion renders as plain language, markers stripped. */
const plainAnswer = (text: string) =>
  text
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1$2");

/** After a run: the agent's conclusion in plain language stays
    visible on the card, with an "In simple words" panel that explains
    what the agent found or decided — built deterministically from the
    structured tool results (or, when there is nothing structured to
    explain, a one-line restatement of the answer). The technical steps
    (reasoning, tool calls, tool results) live behind a fold —
    collapsed by default, one tap to inspect the real run. The trace
    itself is unchanged. */
function AgentResultView({
  result,
  agentId,
  asOf,
  panelId,
  open,
  onToggle,
}: {
  result: AgentRunResult;
  agentId: AgentId;
  asOf: Date;
  panelId: string;
  open: boolean;
  onToggle: () => void;
}) {
  const answer = result.trace.find((s) => s.kind === "answer");
  const technical = result.trace.filter((s) => s.kind !== "answer");
  const explained = simpleWordsLines(agentId, result, asOf);
  const simple =
    explained.length > 0
      ? explained
      : answer
        ? [fallbackSimpleWords(answer.text)]
        : [];
  return (
    <div className="mt-5 border-t border-paper-ink/10 pt-5">
      {answer && (
        <div>
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${TRACE_LABEL.answer}`}
          >
            Answer
          </span>
          <p className="mt-1.5 text-[13px] leading-relaxed font-semibold break-words text-paper-ink">
            {plainAnswer(answer.text)}
          </p>
        </div>
      )}
      {simple.length > 0 && (
        <div className="mt-4 rounded-2xl bg-parrot/10 px-4 py-3.5 ring-1 ring-parrot/25">
          <span className="inline-flex rounded-full bg-green-deep px-2 py-0.5 text-[11px] font-semibold text-white">
            In simple words
          </span>
          <div className="mt-2 space-y-1.5">
            {simple.map((line, i) => (
              <p key={i} className="text-[13px] leading-relaxed text-paper-ink">
                {line}
              </p>
            ))}
          </div>
        </div>
      )}
      {technical.length > 0 && (
        <div className="mt-4">
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-controls={panelId}
            className="flex w-full items-center justify-between gap-3 rounded-2xl border border-paper-ink/15 bg-white px-4 py-3 text-left text-sm font-semibold text-paper-ink shadow-sm transition-colors hover:border-green-deep/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-deep"
          >
            <span className="flex min-w-0 items-center gap-2">
              Technical trace
              <span className="rounded-full bg-paper-2 px-2 py-0.5 text-[11px] font-semibold text-paper-muted ring-1 ring-paper-ink/10 tabular-nums">
                {technical.length} steps
              </span>
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-green-deep transition-transform duration-300 ${open ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>
          {open && (
            <motion.div
              id={panelId}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE }}
            >
              <TraceView steps={technical} />
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}
function StatusPill({
  status,
  keyPresent,
  error,
}: {
  status: RunStatus;
  keyPresent: boolean;
  error?: string;
}) {
  if (!keyPresent)
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-500/30">
        Not run — needs a Gemini API key
      </span>
    );
  if (status === "running")
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-green-deep px-2.5 py-1 text-[11px] font-semibold text-white">
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> Running — talking to Gemini…
      </span>
    );
  if (status === "done")
    return (
      <span className="inline-flex items-center rounded-full bg-green-deep/10 px-2.5 py-1 text-[11px] font-semibold text-green-deep ring-1 ring-green-deep/30">
        Ran — see technical trace
      </span>
    );
  if (status === "error")
    return (
      <span className="inline-flex items-center rounded-full bg-red-deep px-2.5 py-1 text-[11px] font-semibold text-white">
        Run failed{error ? `: ${error}` : ""}
      </span>
    );
  return (
    <span className="inline-flex items-center rounded-full bg-paper-ink/8 px-2.5 py-1 text-[11px] font-semibold text-paper-muted">
      Not run yet
    </span>
  );
}

export default function Agents({ forecasts, asOf }: { forecasts: Forecast[]; asOf: Date }) {
  const [keyPresent] = useState(() => hasGeminiKey());
  const toolset = useMemo(() => createAgentTools(asOf), [asOf]);

  const critical = useMemo(
    () => forecasts.filter((f) => f.risk === "out" || f.risk === "critical"),
    [forecasts],
  );
  const toOrder = useMemo(
    () => forecasts.filter((f) => f.reorderQty > 0 && f.risk !== "ok"),
    [forecasts],
  );

  const [states, setStates] = useState<Record<AgentId, AgentState>>({
    intake: EMPTY_STATE,
    matcher: EMPTY_STATE,
    purchase: EMPTY_STATE,
    coordinator: EMPTY_STATE,
  });
  /** Technical-trace fold per card — collapsed by default. */
  const [traceOpen, setTraceOpen] = useState<Record<AgentId, boolean>>({
    intake: false,
    matcher: false,
    purchase: false,
    coordinator: false,
  });
  const toggleTrace = (id: AgentId) =>
    setTraceOpen((o) => ({ ...o, [id]: !o[id] }));
  const [intakeText, setIntakeText] = useState(
    "Amoxicillin finished at Gojra, 40 patients a day, can Faisalabad send some?",
  );
  const [crewRunning, setCrewRunning] = useState(false);

  const setAgentState = (id: AgentId, patch: AgentState) =>
    setStates((s) => ({ ...s, [id]: patch }));

  /** Run one real agent. Throws are caught and shown, never papered over. */
  const runOne = async (id: AgentId, task: string) => {
    const model = getGeminiModel();
    if (!model) {
      setAgentState(id, { status: "error", error: `No ${GEMINI_ENV_VAR} configured.` });
      return;
    }
    setAgentState(id, { status: "running" });
    try {
      const result = await runAgent(agentDef(id), model, toolset, task);
      setAgentState(id, { status: "done", result });
    } catch (err) {
      setAgentState(id, {
        status: "error",
        error: err instanceof Error ? err.message : String(err),
      });
    }
  };

  const runCrew = async () => {
    if (crewRunning || !keyPresent) return;
    setCrewRunning(true);
    try {
      const criticalList = critical.map((f) => ({
        facility: facilityName(f.item.facilityId),
        drug: medicineName(f.item.medicineId),
        daysLeft: coverLabel(f),
      }));
      const orderList = toOrder.map((f) => ({
        facility: facilityName(f.item.facilityId),
        drug: medicineName(f.item.medicineId),
        qty: f.reorderQty,
      }));
      await runOne("matcher", matcherTask(criticalList));
      await runOne("purchase", purchaseTask(orderList));
      await runOne("coordinator", coordinatorTask(criticalList));
    } finally {
      setCrewRunning(false);
    }
  };

  const parseIntake = async () => {
    if (!keyPresent || !intakeText.trim()) return;
    await runOne("intake", intakeTask(intakeText.trim()));
  };

  return (
    <section id="agents" aria-label="Agent crew" className="scroll-mt-24 border-t border-paper-ink/10 bg-field-agents">
      <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <SectionHead
          title={
            <>
              The agent crew, <span className="text-green-deep">doing the work.</span>
            </>
          }
          sub="Four real LangChain agents on Gemini, each with tools bound to the deterministic forecast. Each card shows the agent's conclusion in plain language, with an “In simple words” panel explaining what it found or decided; the full technical trace — reasoning, tool calls, tool results — sits behind a fold on the card, collapsed until you open it. The forecast stays deterministic; the agents do the reasoning and the language."
        />

        {/* Honest needs-key state — no key, no run, no invented output. */}
        {!keyPresent && (
          <Reveal className="mt-12">
            <div className="surface p-6 sm:p-7">
            <div className="flex items-start gap-3">
              <span className="icon-tile">
                <KeyRound className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h3 className="text-lg font-semibold">Agents need a Gemini API key to run</h3>
                <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-paper-muted">
                  The four agents below are real LangChain agents, but they cannot run
                  without a key — so they are not pretending to. Nothing on this page
                  is agent output until a real run happens.
                </p>
              </div>
            </div>
            <p className="mt-4 text-[13px] leading-relaxed break-words text-paper-muted">
              <span className="font-mono font-semibold text-paper-ink">{GEMINI_ENV_VAR}</span>
              {" — set it in a local "}
              <span className="font-semibold text-paper-ink">.env</span>
              {" file (see .env.example), then restart the dev server. Get a key at "}
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-green-deep underline"
              >
                Google AI Studio
              </a>
              {". Never commit .env. A VITE_ key ships to the browser, so restrict it in AI Studio to this site."}
            </p>
            </div>
          </Reveal>
        )}

        {keyPresent && (
          <div className="mt-12">
            <button
              type="button"
              onClick={runCrew}
              disabled={crewRunning}
              className="btn btn-primary px-6 py-3.5 text-sm"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              {crewRunning ? "Agents running…" : "Run the agent crew"}
            </button>
            <p className="mt-3 text-xs text-paper-muted">
              Runs Matcher, Purchase, then Coordinator — each a real Gemini call with tools.
            </p>
          </div>
        )}

        <motion.div
          className="mt-8 grid gap-4 md:grid-cols-2"
          variants={staggerParent}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-80px" }}
        >
          {(Object.keys(AGENT_ICONS) as AgentId[]).map((id) => {
            const def = agentDef(id);
            const Icon = AGENT_ICONS[id];
            const s = states[id];
            return (
              <motion.article
                key={id}
                variants={staggerChild}
                id={`agent-${id}`}
                aria-label={`${def.name}`}
                className="surface surface-hover scroll-mt-24 p-6"
              >
                <div className="flex items-start gap-3">
                  <span className="icon-tile-solid">
                    <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-semibold">{def.name}</h3>
                    <p className="mt-1 text-[13px] leading-relaxed text-paper-muted">{def.job}</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {def.toolNames.map((t) => (
                    <span
                      key={t}
                      className="rounded-full bg-paper-2 px-2.5 py-1 text-[11px] font-semibold text-paper-muted ring-1 ring-paper-ink/10"
                    >
                      {t}
                    </span>
                  ))}
                </div>

                <div className="mt-4">
                  <StatusPill status={s.status} keyPresent={keyPresent} error={s.error} />
                </div>

                {id === "intake" && (
                  <div className="mt-5">
                    <label htmlFor="intake-text" className="text-[13px] font-semibold">
                      Try it — write like a facility worker:
                    </label>
                    <textarea
                      id="intake-text"
                      value={intakeText}
                      onChange={(e) => setIntakeText(e.target.value)}
                      disabled={!keyPresent || s.status === "running"}
                      rows={3}
                      className="mt-2 w-full resize-y rounded-2xl border border-paper-ink/20 bg-white px-3.5 py-2.5 text-sm leading-relaxed shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-deep disabled:cursor-not-allowed disabled:bg-paper-2 disabled:text-paper-muted"
                    />
                    <button
                      type="button"
                      onClick={parseIntake}
                      disabled={!keyPresent || s.status === "running" || !intakeText.trim()}
                      className="btn btn-primary mt-3 px-4 py-2.5 text-[13px]"
                    >
                      <Bot className="h-4 w-4" aria-hidden="true" />
                      {s.status === "running" ? "Parsing…" : "Parse with the Intake Agent"}
                    </button>
                    {!keyPresent && (
                      <p className="mt-2 text-xs text-paper-muted">
                        Disabled — the Intake Agent needs a Gemini API key to run.
                      </p>
                    )}
                  </div>
                )}

                {s.status === "done" && s.result && (
                  <AgentResultView
                    result={s.result}
                    agentId={id}
                    asOf={asOf}
                    panelId={`trace-panel-${id}`}
                    open={traceOpen[id]}
                    onToggle={() => toggleTrace(id)}
                  />
                )}
                {s.status === "error" && (
                  <p className="mt-5 border-t border-paper-ink/10 pt-4 text-[13px] leading-relaxed text-red-deep">
                    Run failed — no trace to show. Error: {s.error}
                  </p>
                )}
                {s.status === "idle" && keyPresent && id !== "intake" && (
                  <p className="mt-5 border-t border-paper-ink/10 pt-4 text-[13px] text-paper-muted">
                    No run yet — press “Run the agent crew” above.
                  </p>
                )}
              </motion.article>
            );
          })}
        </motion.div>

        <p className="mt-8 text-xs leading-relaxed text-paper-muted">
          The forecast is deterministic
          (days of cover = stock ÷ daily usage); only the agents&apos; reasoning is Gemini.
          Critical rows on the board:{" "}
          {critical
            .map((f) => `${medicineName(f.item.medicineId)} at ${facilityName(f.item.facilityId)} (${fmtDays(f.daysOfCover)} left)`)
            .join("; ")}
          .
        </p>
      </div>
    </section>
  );
}
