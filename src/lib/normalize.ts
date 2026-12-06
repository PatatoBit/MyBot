import { isCardId, type CardId } from "@/content/cards";
import { askPatBlurb } from "@/content/contact";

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

/** True for the protocol token or a leaked Ask-Pat UI blurb. */
export function isUnknownReply(text: string): boolean {
  const trimmed = text.trim();
  return isUnknownToken(trimmed) || trimmed === askPatBlurb;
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

  // Preferred form: CARD:<id> alone on the final line.
  const alone = /^CARD:([a-z0-9_-]+)\s*$/i.exec(last);
  if (alone) {
    const body = lines.slice(0, -1).join("\n").trim();
    const id = alone[1].toLowerCase();
    if (isCardId(id)) {
      return { body, card: id };
    }
    return { body };
  }

  // LLMs sometimes append CARD:<id> on the same line as the answer.
  const inline = /(?:^|\s)CARD:([a-z0-9_-]+)\s*$/i.exec(last);
  if (inline) {
    const cleanedLast = last.slice(0, inline.index).trim();
    const body = [...lines.slice(0, -1), cleanedLast]
      .join("\n")
      .trim();
    const id = inline[1].toLowerCase();
    if (isCardId(id)) {
      return { body, card: id };
    }
    return { body };
  }

  return { body: trimmed };
}

export function parseAssistantReply(text: string): ParsedAssistantReply {
  const { body, card } = extractCardTrailer(text);
  if (isUnknownReply(text) || isUnknownReply(body)) {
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
