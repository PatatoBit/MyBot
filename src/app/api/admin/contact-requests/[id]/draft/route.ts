import { NextResponse } from "next/server";
import {
  checkAdminPassword,
  passwordFromBody,
} from "@/lib/admin-auth";
import { getLlmConfig, getSupabaseConfig, isDevAdminOpen } from "@/lib/env";
import { draftKnowledgePatch } from "@/lib/knowledge-patch";
import { createServerClient, getKnowledge } from "@/lib/supabase";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;

  let body: {
    password?: unknown;
    visitorAnswer?: unknown;
    question?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Please send a JSON body." }, { status: 400 });
  }

  const denied = checkAdminPassword(passwordFromBody(body));
  if (denied) return denied;

  const visitorAnswer =
    typeof body.visitorAnswer === "string" ? body.visitorAnswer.trim() : "";
  const question = typeof body.question === "string" ? body.question.trim() : "";

  if (!id || !visitorAnswer || !question) {
    return NextResponse.json(
      { error: "Send question and visitorAnswer." },
      { status: 400 },
    );
  }

  const supabaseConfig = getSupabaseConfig();
  if (!supabaseConfig.ok) {
    return NextResponse.json({ error: supabaseConfig.error }, { status: 503 });
  }

  const llmConfig = getLlmConfig();
  if (!llmConfig.ok) {
    return NextResponse.json({ error: llmConfig.error }, { status: 503 });
  }

  const supabase = createServerClient(supabaseConfig.config);
  const knowledgeResult = await getKnowledge(
    supabase,
    supabaseConfig.config.ownerId,
  );

  if (knowledgeResult.error) {
    return NextResponse.json(
      { error: "Could not load knowledge for drafting." },
      { status: 500 },
    );
  }

  const knowledgeText = (knowledgeResult.data ?? [])
    .map((row) => `# ${row.title}\n\n${row.body}`)
    .join("\n\n")
    .trim();

  if (!knowledgeText) {
    return NextResponse.json(
      { error: "No knowledge has been seeded yet." },
      { status: 503 },
    );
  }

  try {
    const draft = await draftKnowledgePatch(
      llmConfig.config,
      knowledgeText,
      question,
      visitorAnswer,
    );
    return NextResponse.json({ draft, openDev: isDevAdminOpen() });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Could not draft a knowledge patch.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
