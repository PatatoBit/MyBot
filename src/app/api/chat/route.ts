import { NextResponse } from "next/server";
import { ageAnswer } from "@/content/age";
import { isAgeQuestion } from "@/lib/age";
import {
  writeChatAnalytics,
  type QuestionOutcome,
} from "@/lib/chat-analytics";
import { getLlmConfig, getSupabaseConfig } from "@/lib/env";
import {
  completeFromKnowledge,
  MAX_HISTORY_MESSAGES,
  type ConversationMessage,
} from "@/lib/llm";
import {
  encodeCachedAnswer,
  isUnknownReply,
  normalizeQuestion,
  parseAssistantReply,
} from "@/lib/normalize";
import {
  createServerClient,
  getCachedAnswer,
  getKnowledge,
  insertQuestionEvent,
  putCachedAnswer,
} from "@/lib/supabase";

type ChatBody = {
  question?: unknown;
  history?: unknown;
};

const MAX_HISTORY_CONTENT_LENGTH = 2_000;

function parseHistory(value: unknown): ConversationMessage[] {
  if (!Array.isArray(value)) return [];

  const messages: ConversationMessage[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if (role !== "user" && role !== "assistant") continue;
    if (typeof content !== "string") continue;
    const trimmed = content.trim();
    if (!trimmed) continue;
    // UI shows a leave-an-email blurb for UNKNOWN; restore the token for the model.
    const normalized =
      role === "assistant" && isUnknownReply(trimmed) ? "UNKNOWN" : trimmed;
    messages.push({
      role,
      content: normalized.slice(0, MAX_HISTORY_CONTENT_LENGTH),
    });
  }

  return messages.slice(-MAX_HISTORY_MESSAGES);
}

async function recordQuestion(input: {
  ownerId: string;
  question: string;
  questionNormalized: string;
  outcome: QuestionOutcome;
  hasHistory: boolean;
}): Promise<void> {
  writeChatAnalytics({
    ownerId: input.ownerId,
    outcome: input.outcome,
    questionNormalized: input.questionNormalized,
  });

  try {
    const supabaseConfig = getSupabaseConfig();
    if (!supabaseConfig.ok) return;
    const supabase = createServerClient(supabaseConfig.config);
    await insertQuestionEvent(supabase, input.ownerId, {
      question: input.question,
      questionNormalized: input.questionNormalized,
      outcome: input.outcome,
      hasHistory: input.hasHistory,
    });
  } catch {
    // Never fail chat on logging.
  }
}

function tryRecordQuestion(input: {
  question: string;
  questionNormalized: string;
  outcome: QuestionOutcome;
  hasHistory: boolean;
}): void {
  const supabaseConfig = getSupabaseConfig();
  if (!supabaseConfig.ok) return;
  void recordQuestion({
    ownerId: supabaseConfig.config.ownerId,
    ...input,
  });
}

export async function POST(request: Request) {
  let body: ChatBody;
  try {
    body = (await request.json()) as ChatBody;
  } catch {
    return NextResponse.json(
      { error: "Please send a JSON body with a question." },
      { status: 400 },
    );
  }

  const question = typeof body.question === "string" ? body.question : "";
  const normalized = normalizeQuestion(question);
  if (!normalized) {
    return NextResponse.json(
      { error: "Please type a question first." },
      { status: 400 },
    );
  }

  const history = parseHistory(body.history);
  const hasHistory = history.length > 0;
  const trimmedQuestion = question.trim();

  if (isAgeQuestion(question)) {
    tryRecordQuestion({
      question: trimmedQuestion,
      questionNormalized: normalized,
      outcome: "age",
      hasHistory,
    });
    return NextResponse.json({
      answer: ageAnswer,
      card: "age",
      cached: false,
    });
  }

  const supabaseConfig = getSupabaseConfig();
  if (!supabaseConfig.ok) {
    return NextResponse.json({ error: supabaseConfig.error }, { status: 503 });
  }

  const { ownerId } = supabaseConfig.config;
  const supabase = createServerClient(supabaseConfig.config);

  // Exact-match FAQ cache is only safe for standalone questions.
  if (!hasHistory) {
    const cached = await getCachedAnswer(supabase, ownerId, normalized);

    if (cached.error) {
      return NextResponse.json(
        {
          error:
            "Could not read the answer cache. Check that the migration has been applied.",
        },
        { status: 500 },
      );
    }

    if (cached.data) {
      const parsed = parseAssistantReply(cached.data.answer);
      if (parsed.type === "unknown") {
        void recordQuestion({
          ownerId,
          question: trimmedQuestion,
          questionNormalized: normalized,
          outcome: "unknown",
          hasHistory,
        });
        return NextResponse.json({ unknown: true, cached: true });
      }
      void recordQuestion({
        ownerId,
        question: trimmedQuestion,
        questionNormalized: normalized,
        outcome: "cached",
        hasHistory,
      });
      return NextResponse.json({
        answer: parsed.answer,
        card: parsed.card,
        cached: true,
      });
    }
  }

  const knowledgeResult = await getKnowledge(supabase, ownerId);

  if (knowledgeResult.error) {
    return NextResponse.json(
      {
        error:
          "Could not load Pat's knowledge. Check that the migration has been applied and npm run seed has been run.",
      },
      { status: 500 },
    );
  }

  const knowledgeText = (knowledgeResult.data ?? [])
    .map((row) => `# ${row.title}\n\n${row.body}`)
    .join("\n\n")
    .trim();

  if (!knowledgeText) {
    return NextResponse.json(
      {
        error:
          "No knowledge has been seeded yet. Run npm run seed after setting .env.local.",
      },
      { status: 503 },
    );
  }

  const llmConfig = getLlmConfig();
  if (!llmConfig.ok) {
    return NextResponse.json({ error: llmConfig.error }, { status: 503 });
  }

  let rawAnswer: string;
  try {
    rawAnswer = await completeFromKnowledge(
      llmConfig.config,
      knowledgeText,
      trimmedQuestion,
      history,
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "The language model could not answer right now.";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  const parsed = parseAssistantReply(rawAnswer);
  if (parsed.type === "unknown") {
    void recordQuestion({
      ownerId,
      question: trimmedQuestion,
      questionNormalized: normalized,
      outcome: "unknown",
      hasHistory,
    });
    return NextResponse.json({ unknown: true });
  }

  void recordQuestion({
    ownerId,
    question: trimmedQuestion,
    questionNormalized: normalized,
    outcome: "answered",
    hasHistory,
  });

  if (!hasHistory) {
    const stored = encodeCachedAnswer(parsed.answer, parsed.card);
    const insert = await putCachedAnswer(supabase, ownerId, normalized, stored);

    if (insert.error) {
      return NextResponse.json({
        answer: parsed.answer,
        card: parsed.card,
        cached: false,
        warning: "Answered, but could not save to the cache.",
      });
    }
  }

  return NextResponse.json({
    answer: parsed.answer,
    card: parsed.card,
    cached: false,
  });
}
