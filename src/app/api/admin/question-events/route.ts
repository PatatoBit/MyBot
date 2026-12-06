import { NextResponse } from "next/server";
import { checkAdminPassword } from "@/lib/admin-auth";
import { getSupabaseConfig, isDevAdminOpen } from "@/lib/env";
import { createServerClient, listQuestionEvents } from "@/lib/supabase";

export async function GET(request: Request) {
  const denied = checkAdminPassword(request.headers.get("x-admin-password"));
  if (denied) return denied;

  const supabaseConfig = getSupabaseConfig();
  if (!supabaseConfig.ok) {
    return NextResponse.json({ error: supabaseConfig.error }, { status: 503 });
  }

  const url = new URL(request.url);
  const limitParam = url.searchParams.get("limit");
  const parsedLimit = limitParam ? Number.parseInt(limitParam, 10) : 100;
  const limit = Number.isFinite(parsedLimit) ? parsedLimit : 100;

  const supabase = createServerClient(supabaseConfig.config);
  const result = await listQuestionEvents(
    supabase,
    supabaseConfig.config.ownerId,
    limit,
  );

  if (result.error) {
    return NextResponse.json(
      {
        error:
          "Could not load question events. Check that the question_events migration has been applied.",
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    events: result.data ?? [],
    openDev: isDevAdminOpen(),
  });
}
