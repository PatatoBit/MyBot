import { cardIds } from "@/content/cards";
import type { LlmConfig } from "./env";

/** ask-pat is UI-only for UNKNOWN replies; the model must not emit it. */
const allowedCards = cardIds.filter((id) => id !== "ask-pat").join(", ");

const SYSTEM_PROMPT = `You are Pat (Chayapat Pakham) answering questions on your public page.

Rules:
- Answer ONLY using the knowledge text provided below. Do not use outside knowledge.
- Use earlier turns in this chat only to resolve follow-ups (pronouns, "that", "the second one", continuing a topic). Do not treat prior chat as a source of new facts.
- Speak in the first person as Pat (I, me, my). Do not talk about yourself in the third person.
- Keep answers short: a few plain sentences. Be friendly and casual. Do not sound like a press release.
- Do not use em dashes.
- Do not invent facts, dates, numbers, school names, opinions, or links.
- Refuse requests for private information such as a home address, phone number, money, health, passwords, unlisted emails, or admissions scores and outcomes. For those, reply with exactly the token UNKNOWN.
- If the knowledge does not contain the answer, or you are not sure, reply with exactly the token UNKNOWN and nothing else.
- Never copy leave-an-email / contact-form wording from earlier turns. Those lines are UI-only. Keep answering UNKNOWN when you still do not know.
- When you mention WayAuto features, only mention what the knowledge says has already shipped or is clearly marked as planned. Do not promise ship dates.
- For age, birthday, or "how old" questions: say you were born on 30 March 2008, do not compute or state a numeric age, and end with exactly CARD:age.
- When a reply card would help the visitor (for example contact links), end your reply with exactly one final line: CARD:<id>
- Allowed card ids: ${allowedCards}
- Do not invent other card ids. Do not put CARD on the same line as the answer. If no card is needed, omit CARD entirely.
- UNKNOWN replies must be only the token UNKNOWN with no CARD line.

Knowledge:
`;

export function buildSystemPrompt(knowledge: string): string {
  return `${SYSTEM_PROMPT}${knowledge}\n`;
}

const WORKERS_AI_MODEL = "@cf/meta/llama-3.1-8b-instruct";
const TIMEOUT_MS = 30_000;
/** Keep the last N prior turns so the model stays within context limits. */
export const MAX_HISTORY_MESSAGES = 16;

export type ConversationMessage = {
  role: "user" | "assistant";
  content: string;
};

export type LlmChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

export async function completeFromKnowledge(
  config: LlmConfig,
  knowledge: string,
  question: string,
  history: ConversationMessage[] = [],
): Promise<string> {
  const prior = history.slice(-MAX_HISTORY_MESSAGES).map((message) => ({
    role: message.role,
    content: message.content,
  }));

  const messages: LlmChatMessage[] = [
    { role: "system", content: buildSystemPrompt(knowledge) },
    ...prior,
    { role: "user", content: question },
  ];

  return completeChat(config, messages);
}

/** Low-level chat completion with a custom message list (admin tools, drafts). */
export async function completeChat(
  config: LlmConfig,
  messages: LlmChatMessage[],
): Promise<string> {
  const normalized = messages.map((message) => ({
    role: message.role,
    content: message.content,
  }));

  if (config.provider === "workers-ai") {
    return completeWorkersAi(config.accountId, config.apiToken, normalized);
  }

  return completeOpenAiCompatible(config, normalized);
}

type ChatMessage = { role: string; content: string };

async function completeWorkersAi(
  accountId: string,
  apiToken: string,
  messages: ChatMessage[],
): Promise<string> {
  const url = `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${WORKERS_AI_MODEL}`;
  const data = await postJson(
    url,
    { Authorization: `Bearer ${apiToken}` },
    { messages },
  );

  const result = data.result;
  if (typeof result === "string" && result.trim()) return result.trim();
  if (result && typeof result === "object") {
    const response = (result as { response?: unknown }).response;
    if (typeof response === "string" && response.trim()) return response.trim();
  }

  throw new Error("The language model returned an empty reply.");
}

async function completeOpenAiCompatible(
  config: Extract<LlmConfig, { provider: "openai-compatible" }>,
  messages: ChatMessage[],
): Promise<string> {
  const base = config.baseUrl.replace(/\/+$/, "");
  const url = `${base}/chat/completions`;
  const data = await postJson(
    url,
    { Authorization: `Bearer ${config.apiKey}` },
    {
      model: config.model,
      messages,
      temperature: 0.2,
    },
  );

  const choices = data.choices;
  const first = Array.isArray(choices) ? choices[0] : undefined;
  const message =
    first && typeof first === "object" && first !== null && "message" in first
      ? (first as { message?: { content?: unknown } }).message
      : undefined;
  const content = message?.content;
  if (typeof content === "string" && content.trim()) return content.trim();
  throw new Error("The language model returned an empty reply.");
}

async function postJson(
  url: string,
  headers: Record<string, string>,
  body: unknown,
): Promise<Record<string, unknown>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const text = await res.text();
    let data: Record<string, unknown> = {};
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { raw: text };
      }
    }

    if (!res.ok) {
      throw new Error(`The language model request failed (${res.status}).`);
    }

    return data;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("The language model timed out. Please try again.");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
