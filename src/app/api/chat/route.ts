import { NextResponse } from "next/server";
import { getLlmConfig, getSupabaseConfig } from "@/lib/env";
import { completeFromKnowledge } from "@/lib/llm";
import { isUnknownToken, normalizeQuestion } from "@/lib/normalize";
import {
  createServerClient,
  getCachedAnswer,
  getKnowledge,
  putCachedAnswer,
} from "@/lib/supabase";

type ChatBody = {
  question?: unknown;
};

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

  const supabaseConfig = getSupabaseConfig();
  if (!supabaseConfig.ok) {
    return NextResponse.json({ error: supabaseConfig.error }, { status: 503 });
  }

  const { ownerId } = supabaseConfig.config;
  const supabase = createServerClient(supabaseConfig.config);

  const cached = await getCachedAnswer(supabase, ownerId, normalized);

  if (cached.error) {
    return NextResponse.json(
      { error: "Could not read the answer cache. Check that the migration has been applied." },
      { status: 500 },
    );
  }

  if (cached.data) {
    return NextResponse.json({
      answer: cached.data.answer,
      cached: true,
    });
  }

  const knowledgeResult = await getKnowledge(supabase, ownerId);

  if (knowledgeResult.error) {
    return NextResponse.json(
      { error: "Could not load Pat's knowledge. Check that the migration has been applied and npm run seed has been run." },
      { status: 500 },
    );
  }

  const knowledgeText = (knowledgeResult.data ?? [])
    .map((row) => `# ${row.title}\n\n${row.body}`)
    .join("\n\n")
    .trim();

  if (!knowledgeText) {
    return NextResponse.json(
      { error: "No knowledge has been seeded yet. Run npm run seed after setting .env.local." },
      { status: 503 },
    );
  }

  const llmConfig = getLlmConfig();
  if (!llmConfig.ok) {
    return NextResponse.json({ error: llmConfig.error }, { status: 503 });
  }

  let answer: string;
  try {
    answer = await completeFromKnowledge(
      llmConfig.config,
      knowledgeText,
      question.trim(),
    );
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "The language model could not answer right now.";
    return NextResponse.json({ error: message }, { status: 502 });
  }

  if (isUnknownToken(answer)) {
    return NextResponse.json({ unknown: true });
  }

  const insert = await putCachedAnswer(supabase, ownerId, normalized, answer);

  if (insert.error) {
    return NextResponse.json({ answer, cached: false, warning: "Answered, but could not save to the cache." });
  }

  return NextResponse.json({ answer, cached: false });
}
