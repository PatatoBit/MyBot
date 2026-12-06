import { NextResponse } from "next/server";
import {
  checkAdminPassword,
  passwordFromBody,
} from "@/lib/admin-auth";
import { getSupabaseConfig, isDevAdminOpen } from "@/lib/env";
import { createServerClient, getKnowledge } from "@/lib/supabase";

export async function GET(request: Request) {
  const denied = checkAdminPassword(request.headers.get("x-admin-password"));
  if (denied) return denied;

  const supabaseConfig = getSupabaseConfig();
  if (!supabaseConfig.ok) {
    return NextResponse.json({ error: supabaseConfig.error }, { status: 503 });
  }

  const supabase = createServerClient(supabaseConfig.config);
  const result = await getKnowledge(supabase, supabaseConfig.config.ownerId);

  if (result.error) {
    return NextResponse.json(
      {
        error:
          "Could not load knowledge. Check that the migration has been applied.",
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    knowledge: result.data?.[0] ?? null,
    openDev: isDevAdminOpen(),
  });
}

export async function POST(request: Request) {
  let body: { password?: unknown; title?: unknown; body?: unknown };
  try {
    body = (await request.json()) as {
      password?: unknown;
      title?: unknown;
      body?: unknown;
    };
  } catch {
    return NextResponse.json({ error: "Please send a JSON body." }, { status: 400 });
  }

  const denied = checkAdminPassword(passwordFromBody(body));
  if (denied) return denied;

  const text = typeof body.body === "string" ? body.body.trim() : "";
  if (!text) {
    return NextResponse.json(
      { error: "Knowledge text cannot be empty." },
      { status: 400 },
    );
  }

  const title =
    typeof body.title === "string" && body.title.trim()
      ? body.title.trim()
      : "About Pat";

  const supabaseConfig = getSupabaseConfig();
  if (!supabaseConfig.ok) {
    return NextResponse.json({ error: supabaseConfig.error }, { status: 503 });
  }

  const supabase = createServerClient(supabaseConfig.config);
  const existing = await supabase
    .from("knowledge")
    .select("id")
    .eq("owner_id", supabaseConfig.config.ownerId)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing.error) {
    return NextResponse.json(
      {
        error:
          "Could not update knowledge. Check that the migration has been applied.",
      },
      { status: 500 },
    );
  }

  const payload = {
    owner_id: supabaseConfig.config.ownerId,
    title,
    body: text,
    updated_at: new Date().toISOString(),
    ...(existing.data?.id ? { id: existing.data.id } : {}),
  };

  const saved = await supabase
    .from("knowledge")
    .upsert(payload, { onConflict: "id" })
    .select("id, title, body, updated_at")
    .single();

  if (saved.error) {
    return NextResponse.json(
      { error: "Could not save knowledge." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    knowledge: saved.data,
    openDev: isDevAdminOpen(),
  });
}
