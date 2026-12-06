import { NextResponse } from "next/server";
import { getAdminPassword, isDevAdminOpen } from "./env";

export function unauthorized(message: string, status = 401) {
  return NextResponse.json({ error: message }, { status });
}

export function checkAdminPassword(provided: string | null): NextResponse | null {
  if (isDevAdminOpen()) return null;

  const expected = getAdminPassword();
  if (!expected) {
    return unauthorized(
      "Admin is disabled. Set ADMIN_PASSWORD in .env.local, or run `npm run dev` so the editor opens automatically. It needs real auth before any public deploy.",
      503,
    );
  }
  if (!provided || provided !== expected) {
    return unauthorized("Wrong password.");
  }
  return null;
}

export function passwordFromBody(body: { password?: unknown }): string | null {
  return typeof body.password === "string" ? body.password : null;
}
