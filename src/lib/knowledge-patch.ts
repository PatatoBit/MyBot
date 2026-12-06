import type { LlmConfig } from "./env";
import { completeChat } from "./llm";

export const FALLBACK_SECTION = "From recent questions";

export type KnowledgePatchDraft = {
  section: string;
  markdown: string;
  private?: boolean;
  reason?: string;
};

const DRAFT_INSTRUCTIONS = `You help maintain Pat's public knowledge file for his chatbot.

Propose a short knowledge patch from the visitor question and Pat's answer.

Rules:
- Output ONLY a single JSON object, no markdown fences, no extra text.
- Shape: {"section":"...","markdown":"...","private":false}
- "section" must be one of the listed headings when the fact belongs there, otherwise exactly "${FALLBACK_SECTION}".
- "markdown" is 1-4 short sentences in third-person public-safe voice (Pat / he / his). Do not write first person.
- The markdown MUST stand alone as a full fact: weave the visitor question's meaning into the sentence with Pat's answer. Never write bare answers like "Pat noted: X." Example: question "what is his primary school" + answer "Example School" -> "Pat's primary school was Example School."
- Do not invent facts beyond Pat's answer. Soften or omit private details.
- If the answer is private (home address, phone, money, health, passwords, unlisted emails, admissions scores/outcomes), set "private": true, leave "markdown" empty, and set "reason" briefly.
- Do not include the visitor's email or name.
- Do not use em dashes.`;

export async function draftKnowledgePatch(
  config: LlmConfig,
  knowledge: string,
  question: string,
  visitorAnswer: string,
): Promise<KnowledgePatchDraft> {
  const headings = listKnowledgeHeadings(knowledge);
  const prompt = [
    DRAFT_INSTRUCTIONS,
    "",
    "Available section headings:",
    headings.length > 0 ? headings.map((h) => `- ${h}`).join("\n") : `- ${FALLBACK_SECTION}`,
    "",
    "Visitor question:",
    question.trim(),
    "",
    "Pat's answer to the visitor:",
    visitorAnswer.trim(),
    "",
    'Reply with JSON only, for example: {"section":"Education and achievements","markdown":"Pat studied at Example School.","private":false}',
  ].join("\n");

  try {
    // Single user message: Workers AI is more reliable without a heavy system+knowledge dump.
    const raw = await completeChat(config, [
      { role: "user", content: prompt },
    ]);
    return parseKnowledgePatchDraft(raw);
  } catch {
    return fallbackKnowledgePatch(question, visitorAnswer);
  }
}

/** Deterministic draft when the model returns empty/invalid output. */
export function fallbackKnowledgePatch(
  question: string,
  visitorAnswer: string,
): KnowledgePatchDraft {
  const answer = visitorAnswer.trim().replace(/\s+/g, " ");
  if (!answer) {
    return {
      section: FALLBACK_SECTION,
      markdown: "",
      private: true,
      reason: "empty answer",
    };
  }

  return {
    section: guessSection(question),
    markdown: buildFallbackFact(question, answer),
    private: false,
  };
}

/** Turn Q+A into a standalone third-person fact sentence. */
export function buildFallbackFact(question: string, answer: string): string {
  const q = question.trim().replace(/[?!.]+$/g, "").replace(/\s+/g, " ");
  const a = answer.trim().replace(/\s+/g, " ").replace(/[.]+$/g, "");

  const whatIs =
    /^(?:what|where|who|when|which)\s+(?:is|are|was|were)\s+(?:pat'?s|his|her)\s+(.+)$/i.exec(
      q,
    );
  if (whatIs) {
    const topic = whatIs[1].trim();
    return `Pat's ${topic} is ${a}.`;
  }

  const whatIsBare =
    /^(?:what|where|who|when|which)\s+(?:is|are|was|were)\s+(.+)$/i.exec(q);
  if (whatIsBare) {
    const topic = whatIsBare[1].trim().replace(/^(pat'?s|his|her)\s+/i, "");
    return `Pat's ${topic} is ${a}.`;
  }

  return `When asked "${q}", Pat's public answer is that ${a}.`;
}

function guessSection(question: string): string {
  const q = question.toLowerCase();
  if (/(school|stud|educat|universit|college)/.test(q)) {
    return "Education and achievements";
  }
  if (/(project|app|build|wayauto|work)/.test(q)) {
    return "Projects";
  }
  if (/(contact|email|reach|twitter|github)/.test(q)) {
    return "How to contact him or find him online";
  }
  if (/(hobby|fun|like|sister|family|girlfriend|friend)/.test(q)) {
    return "Fun facts";
  }
  return FALLBACK_SECTION;
}

export function listKnowledgeHeadings(knowledge: string): string[] {
  const headings: string[] = [];
  for (const line of knowledge.split("\n")) {
    const match = /^(#{2,3})\s+(.+?)\s*$/.exec(line.trim());
    if (!match) continue;
    const title = match[2].trim();
    if (title && !headings.includes(title)) headings.push(title);
  }
  return headings;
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
