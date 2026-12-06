import { NextResponse } from "next/server";
import {
  checkAdminPassword,
  passwordFromBody,
} from "@/lib/admin-auth";
import { publishContactRequest } from "@/lib/contact-actions";
import { FALLBACK_SECTION } from "@/lib/knowledge-patch";
import { isDevAdminOpen } from "@/lib/env";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;

  let body: {
    password?: unknown;
    visitorAnswer?: unknown;
    section?: unknown;
    knowledgePatch?: unknown;
    skipKnowledge?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Please send a JSON body." }, { status: 400 });
  }

  const denied = checkAdminPassword(passwordFromBody(body));
  if (denied) return denied;

  const result = await publishContactRequest({
    id,
    visitorAnswer:
      typeof body.visitorAnswer === "string" ? body.visitorAnswer : "",
    section:
      typeof body.section === "string" && body.section.trim()
        ? body.section.trim()
        : FALLBACK_SECTION,
    knowledgePatch:
      typeof body.knowledgePatch === "string" ? body.knowledgePatch : "",
    skipKnowledge: body.skipKnowledge === true,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.status ?? 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    warning: result.warning,
    openDev: isDevAdminOpen(),
  });
}
