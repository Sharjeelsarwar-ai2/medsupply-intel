// Gemini provider — MedSupply Intel (PromptWars x TCU).
// The agents run on the Gemini chat model through LangChain
// (@langchain/google-genai). The key comes from the environment only.
//
// Env var: VITE_GEMINI_API_KEY — set it in a local `.env` file (see
// `.env.example`). NEVER hardcode a key, never commit `.env`, never print
// a key value. A VITE_ key ships to the browser: that is demo-appropriate
// (same trade-off as Khoon-e-Hayat), but restrict the key in Google AI
// Studio to the MedSupply Intel site / your own use.
//
// When no key is configured, getGeminiModel() returns null and the UI
// shows an honest "agents need a key" state — no fake agent run, no
// simulated trace. See crew.ts and components/Agents.tsx.

import { ChatGoogleGenerativeAI } from "@langchain/google-genai";

export const GEMINI_ENV_VAR = "VITE_GEMINI_API_KEY";
export const GEMINI_MODEL = "gemini-3.5-flash-lite";

/** The key, if one is configured anywhere. Null when absent. */
export function getGeminiApiKey(): string | null {
  // Vite inlines import.meta.env in the browser build. (In Node — the
  // test runner — import.meta.env does not exist, so this is null there;
  // tests that need a model pass a dummy key directly.)
  const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> })
    .env;
  const key = viteEnv?.[GEMINI_ENV_VAR];
  return key && key.trim().length > 0 ? key : null;
}

export function hasGeminiKey(): boolean {
  return getGeminiApiKey() !== null;
}

export function createGeminiModel(apiKey: string): ChatGoogleGenerativeAI {
  return new ChatGoogleGenerativeAI({
    model: GEMINI_MODEL,
    apiKey,
    temperature: 0,
  });
}

/** The chat model, or null when no key is configured. */
export function getGeminiModel(): ChatGoogleGenerativeAI | null {
  const key = getGeminiApiKey();
  return key ? createGeminiModel(key) : null;
}
