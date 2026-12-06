import type { LlmConfig } from "./env";
import { completeChat } from "./llm";

export const FALLBACK_SECTION = "From recent questions";

export type KnowledgePatchDraft = {
  section: string;
  markdown: string;
  private?: boolean;
  reason?: string;
};

const DRAFT_SYSTEM = `You help maintain Pat's public knowledge file for his chatbot.

Given the current knowledge text, a visitor question, and Pat's answer, propose a short knowledge patch.

Rules:
- Output ONLY a single JSON object, no markdown fences, no extra text.
- Shape: {"section":"...","markdown":"...","private":false}
- "section" must be an existing ## or ### heading from the knowledge text when the fact belongs there, otherwise exactly "${FALLBACK_SECTION}".
- "markdown" is 1-4 short sentences in the same third-person public-safe voice as the knowledge file (Pat / he / his). Do not write first person.
- Do not invent facts beyond Pat's answer. Soften or omit private details.
- If the answer is private (home address, phone, money, health, passwords, unlisted emails, admissions scores/outcomes, or anything that should not be public), set "private": true, leave "markdown" empty, and set "reason" briefly.
- Do not include the visitor's email or name.
- Do not use em dashes.`;

export async function draftKnowledgePatch(
  config: LlmConfig,
  knowledge: string,
  question: string,
  visitorAnswer: string,
): Promise<KnowledgePatchDraft> {
  const userPrompt = [
    "Current knowledge text:",
    knowledge.trim(),
    "",
    "Visitor question:",
    question.trim(),
    "",
    "Pat's answer to the visitor:",
    visitorAnswer.trim(),
    "",
    "Return the JSON object now.",
  ].join("\n");

  const raw = await completeChat(config, [
    { role: "system", content: DRAFT_SYSTEM },
    { role: "user", content: userPrompt },
  ]);
  return parseKnowledgePatchDraft(raw);
}

export function parseKnowledgePatchDraft(raw: string): KnowledgePatchDraft {
  const trimmed = raw.trim();
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("The model did not return a knowledge draft.");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonMatch[0]);
  } catch {
    throw new Error("The model returned invalid JSON for the knowledge draft.");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("The model returned an empty knowledge draft.");
  }

  const record = parsed as {
    section?: unknown;
    markdown?: unknown;
    private?: unknown;
    reason?: unknown;
  };

  const isPrivate = record.private === true;
  const section =
    typeof record.section === "string" && record.section.trim()
      ? record.section.trim()
      : FALLBACK_SECTION;
  const markdown =
    typeof record.markdown === "string" ? record.markdown.trim() : "";
  const reason =
    typeof record.reason === "string" && record.reason.trim()
      ? record.reason.trim()
      : undefined;

  if (isPrivate) {
    return { section: FALLBACK_SECTION, markdown: "", private: true, reason };
  }

  if (!markdown) {
    throw new Error("The knowledge draft was empty.");
  }

  return { section, markdown, private: false, reason };
}

/** Merge a patch into knowledge markdown under the named section heading. */
export function mergeKnowledgePatch(
  body: string,
  section: string,
  markdown: string,
): string {
  const patch = markdown.trim();
  if (!patch) return body;

  const heading = section.trim() || FALLBACK_SECTION;
  const normalizedBody = body.replace(/\s+$/, "");
  const headingPattern = new RegExp(
    `^(#{2,3})\\s+${escapeRegExp(heading)}\\s*$`,
    "im",
  );
  const match = headingPattern.exec(normalizedBody);

  if (!match || match.index === undefined) {
    const block = `\n\n## ${heading}\n\n${patch}\n`;
    return `${normalizedBody}${block}`.trim() + "\n";
  }

  const headingLineStart = match.index;
  const afterHeading = headingLineStart + match[0].length;
  const rest = normalizedBody.slice(afterHeading);
  const nextHeading = /\n#{2,3}\s+/m.exec(rest);
  const insertAt = nextHeading
    ? afterHeading + nextHeading.index!
    : normalizedBody.length;

  const before = normalizedBody.slice(0, insertAt).replace(/\s+$/, "");
  const after = normalizedBody.slice(insertAt).replace(/^\s+/, "");
  const joined = after
    ? `${before}\n\n${patch}\n\n${after}`
    : `${before}\n\n${patch}\n`;
  return joined.trim() + "\n";
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
