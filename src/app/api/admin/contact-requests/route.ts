import { NextResponse } from "next/server";
import {
  checkAdminPassword,
  passwordFromBody,
} from "@/lib/admin-auth";
import { dismissContactRequest } from "@/lib/contact-actions";
import { getSupabaseConfig, isDevAdminOpen } from "@/lib/env";
import {
  createServerClient,
  listContactRequests,
  type ContactRequestStatus,
} from "@/lib/supabase";

function isStatus(value: unknown): value is ContactRequestStatus {
  return value === "open" || value === "answered" || value === "dismissed";
}

export async function GET(request: Request) {
  const denied = checkAdminPassword(request.headers.get("x-admin-password"));
  if (denied) return denied;

  const supabaseConfig = getSupabaseConfig();
  if (!supabaseConfig.ok) {
    return NextResponse.json({ error: supabaseConfig.error }, { status: 503 });
  }

  const url = new URL(request.url);
  const statusParam = url.searchParams.get("status");
  const status =
    statusParam && isStatus(statusParam) ? statusParam : ("open" as const);

  const supabase = createServerClient(supabaseConfig.config);
  const result = await listContactRequests(
    supabase,
    supabaseConfig.config.ownerId,
    status,
  );

  if (result.error) {
    return NextResponse.json(
      {
        error:
          "Could not load contact requests. Check that the contact_requests migration has been applied.",
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    requests: result.data ?? [],
    openDev: isDevAdminOpen(),
  });
}

export async function POST(request: Request) {
  let body: {
    password?: unknown;
    id?: unknown;
    action?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Please send a JSON body." }, { status: 400 });
  }

  const denied = checkAdminPassword(passwordFromBody(body));
  if (denied) return denied;

  const id = typeof body.id === "string" ? body.id.trim() : "";
  const action = typeof body.action === "string" ? body.action.trim() : "";
  if (!id || action !== "dismiss") {
    return NextResponse.json(
      { error: "Send { id, action: \"dismiss\" }." },
      { status: 400 },
    );
  }

  const result = await dismissContactRequest(id);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status ?? 500 },
    );
  }

  return NextResponse.json({ ok: true, openDev: isDevAdminOpen() });
}
