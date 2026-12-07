// Support agent widget — MedSupply Intel (PromptWars x TCU).
// A floating pill, fixed to the lower-right corner on every viewport,
// that opens a chat panel docked above it. The answers come from the
// REAL support agent in src/lib/agents/support.ts (LangChain on
// Gemini, read-only tools on the loaded dataset) — no canned replies.
//
// The pill sits bottom-right; the slim pill nav lives on the LEFT
// edge, so the two never clash. Escape closes the panel; the input is
// focused on open; the panel is a real <button>-driven toggle with
// aria-expanded / aria-controls. API errors surface honestly in the
// panel ("could not reach the AI — try again"); no key, no run, no
// invented output. Motion uses the shared EASE token, and the app's
// <MotionConfig reducedMotion="user"> makes it jump to final state
// when the visitor prefers reduced motion.

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { MessageCircleQuestion, Send, X } from "lucide-react";
import { GEMINI_ENV_VAR, getGeminiModel } from "../lib/agents/gemini";
import { createAgentTools } from "../lib/agents/tools";
import { askSupport, SUPPORT_STARTERS } from "../lib/agents/support";
import { EASE } from "./motion";

/** Strip the LLM's markdown markers for the plain chat bubbles —
    the same treatment the agent cards give their visible answer. */
function stripMarkdown(text: string): string {
  return text
    .replace(/^\s*\*\s/gm, "• ")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1$2")
    .replace(/`([^`]+)`/g, "$1");
}

interface ChatMessage {
  role: "user" | "assistant" | "error";
  text: string;
}

const PANEL_ID = "support-agent-panel";

export default function SupportAgent({ asOf }: { asOf: Date }) {
  const toolset = useMemo(() => createAgentTools(asOf), [asOf]);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const logRef = useRef<HTMLDivElement>(null);

  // Escape closes the panel.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open ]);

  // Focus the input when the panel opens.
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open ]);

  // Keep the newest message in view.
  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [messages, sending]);

  const send = async (raw: string) => {
    const question = raw.trim();
    if (!question || sending) return;
    setMessages((m) => [...m, { role: "user", text: question }]);
    setInput("");
    setSending(true);
    try {
      const model = getGeminiModel();
      if (!model) {
        throw new Error(
          `No ${GEMINI_ENV_VAR} configured — the support agent needs a Gemini key to run.`,
        );
      }
      const answer = await askSupport(model, toolset, question);
      setMessages((m) => [...m, { role: "assistant", text: stripMarkdown(answer) }]);
    } catch (err) {
      // Honest failure: never a fake answer. No key configured gets its
      // own wording; any API failure lands on the generic line.
      const noKey =
        err instanceof Error && err.message.includes(GEMINI_ENV_VAR);
      setMessages((m) => [
        ...m,
        {
          role: "error",
          text: noKey
            ? `No ${GEMINI_ENV_VAR} configured — the support agent needs a Gemini key to run.`
            : "Sorry — I could not reach the AI. Please try again.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {open && (
        <motion.div
          id={PANEL_ID}
          role="dialog"
          aria-label="Ask the support agent"
          className="surface fixed right-4 bottom-24 z-50 flex max-h-[70vh] w-[min(92vw,380px)] flex-col overflow-hidden sm:right-6 sm:bottom-24"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE }}
        >
          {/* Header */}
          <div className="flex items-start gap-3 bg-green-deep px-4 py-3.5 text-white">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15"
              aria-hidden="true"
            >
              <MessageCircleQuestion className="h-5 w-5" strokeWidth={1.75} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">Ask MedSupply</p>
              <p className="text-xs text-white/80">
                A real AI agent, answering from the demo board
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close the support chat"
              className="rounded-full p-1.5 text-white/80 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Message history */}
          <div
            ref={logRef}
            aria-live="polite"
            className="flex-1 overflow-y-auto px-4 py-4"
          >
            {messages.length === 0 ? (
              <div>
                <p className="text-sm leading-relaxed text-paper-ink">
                  Hi — ask me anything about the board: shortages, transfers,
                  orders. I answer from the demo data, so I will say when
                  something is not in it.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {SUPPORT_STARTERS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void send(q)}
                      disabled={sending}
                      className="rounded-full border border-green-deep/30 bg-green-deep/5 px-3 py-1.5 text-left text-xs font-semibold text-green-deep transition-colors hover:bg-green-deep/10 disabled:opacity-60"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {messages.map((m, i) => (
                  <div
                    key={i}
                    className={
                      m.role === "user"
                        ? "ml-8 rounded-2xl rounded-br-sm bg-green-deep px-3.5 py-2.5 text-sm leading-relaxed text-white"
                        : m.role === "error"
                          ? "mr-8 rounded-2xl rounded-bl-sm bg-red-deep/8 px-3.5 py-2.5 text-sm leading-relaxed text-red-deep"
                          : "mr-8 rounded-2xl rounded-bl-sm bg-green-deep/8 px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line text-paper-ink"
                    }
                  >
                    {m.text}
                  </div>
                ))}
                {sending && (
                  <div className="mr-8 rounded-2xl rounded-bl-sm bg-green-deep/8 px-3.5 py-2.5 text-sm text-paper-muted">
                    Thinking…
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Honesty line + input */}
          <div className="border-t border-paper-ink/10 px-4 pt-2 pb-3">
            <p className="pb-2 text-[11px] leading-snug text-paper-muted">
              Sample facilities, not real stock — figures come from the demo
              board.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
              className="flex items-center gap-2"
            >
              <label htmlFor="support-agent-input" className="sr-only">
                Ask about the medicine supply board
              </label>
              <input
                id="support-agent-input"
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about stock, transfers, orders…"
                autoComplete="off"
                className="min-w-0 flex-1 rounded-full border border-paper-ink/15 bg-white px-3.5 py-2.5 text-sm text-paper-ink placeholder:text-paper-muted focus:border-green-deep focus:outline-2 focus:outline-green-deep"
              />
              <button
                type="submit"
                disabled={sending || !input.trim()}
                aria-label="Send question"
                className="btn btn-primary h-10 w-10 shrink-0 p-0"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </motion.div>
      )}

      {/* Floating pill — bottom-right, green, always visible. */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={PANEL_ID}
        aria-label={open ? "Close the support chat" : "Ask the support agent"}
        className="btn btn-primary fixed right-4 bottom-5 z-50 px-5 py-3 text-sm shadow-lg sm:right-6 sm:bottom-6"
      >
        {open ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <MessageCircleQuestion className="h-5 w-5" aria-hidden="true" />
        )}
        {open ? "Close" : "Ask AI"}
      </button>
    </>
  );
}
