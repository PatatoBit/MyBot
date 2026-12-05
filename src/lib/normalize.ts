import { isCardId, type CardId } from "@/content/cards";

export function normalizeQuestion(question: string): string {
  return question
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[?.!,;:]+$/g, "")
    .trim();
}

export function isUnknownToken(text: string): boolean {
  return /^UNKNOWN\s*[.]?$/i.test(text.trim());
}

export type ParsedAssistantReply =
  | { type: "unknown" }
  | { type: "answer"; answer: string; card?: CardId };

function extractCardTrailer(text: string): {
  body: string;
  card?: CardId;
} {
  const trimmed = text.trim();
  const lines = trimmed.split("\n");
  const last = (lines[lines.length - 1] ?? "").trim();
  const match = /^CARD:([a-z0-9_-]+)\s*$/i.exec(last);
  if (!match) {
    return { body: trimmed };
  }

  const body = lines.slice(0, -1).join("\n").trim();
  const id = match[1].toLowerCase();
  if (isCardId(id)) {
    return { body, card: id };
  }
  return { body };
}

export function parseAssistantReply(text: string): ParsedAssistantReply {
  const { body, card } = extractCardTrailer(text);
  if (isUnknownToken(text) || isUnknownToken(body)) {
    return { type: "unknown" };
  }
  if (card) {
    return { type: "answer", answer: body, card };
  }
  return { type: "answer", answer: body };
}

/** Persist card alongside answer text without a schema change. */
export function encodeCachedAnswer(answer: string, card?: CardId): string {
  return card ? `${answer}\nCARD:${card}` : answer;
}
