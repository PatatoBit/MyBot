import { NextResponse } from "next/server";
import { buildOwnerNotifyEmail, sendEmail } from "@/lib/email";
import {
  getContactEmailConfig,
  getSupabaseConfig,
  getTelegramConfigOptional,
} from "@/lib/env";
import { createServerClient, insertContactRequest } from "@/lib/supabase";
import {
  buildAskPatTelegramNotify,
  sendTelegramMessage,
} from "@/lib/telegram";

const MAX_QUESTION_LENGTH = 2_000;
const MAX_EMAIL_LENGTH = 254;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type ContactBody = {
  question?: unknown;
  email?: unknown;
  website?: unknown;
};

export async function POST(request: Request) {
  let body: ContactBody;
  try {
    body = (await request.json()) as ContactBody;
  } catch {
    return NextResponse.json(
      { error: "Please send a JSON body with a question and email." },
      { status: 400 },
    );
  }

  // Honeypot: bots fill hidden "website" fields.
  if (typeof body.website === "string" && body.website.trim()) {
    return NextResponse.json({ ok: true });
  }

  const question =
    typeof body.question === "string" ? body.question.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";

  if (!question) {
    return NextResponse.json(
      { error: "Please include the question." },
      { status: 400 },
    );
  }
  if (question.length > MAX_QUESTION_LENGTH) {
    return NextResponse.json(
      { error: "That question is too long." },
      { status: 400 },
    );
  }
  if (!email || email.length > MAX_EMAIL_LENGTH || !EMAIL_RE.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email so Pat can reply." },
      { status: 400 },
    );
  }

  const supabaseConfig = getSupabaseConfig();
  if (!supabaseConfig.ok) {
    return NextResponse.json({ error: supabaseConfig.error }, { status: 503 });
  }

  const emailConfig = getContactEmailConfig();
  if (!emailConfig.ok) {
    return NextResponse.json({ error: emailConfig.error }, { status: 503 });
  }

  const supabase = createServerClient(supabaseConfig.config);
  const inserted = await insertContactRequest(
    supabase,
    supabaseConfig.config.ownerId,
    question,
    email,
  );

  if (inserted.error || !inserted.data) {
    return NextResponse.json(
      {
        error:
          "Could not save your note. Check that the contact_requests migration has been applied.",
      },
      { status: 500 },
    );
  }

  const requestId = inserted.data;
  const warnings: string[] = [];

  const telegram = getTelegramConfigOptional();
  if (telegram) {
    const tg = await sendTelegramMessage(
      telegram,
      telegram.allowedChatId,
      buildAskPatTelegramNotify({
        id: requestId,
        question,
        visitorEmail: email,
      }),
    );
    if (!tg.ok) {
      warnings.push("Saved, but Telegram notify failed.");
    }
  }

  const notify = buildOwnerNotifyEmail({
    question,
    visitorEmail: email,
    adminUrl: `${emailConfig.config.siteUrl}/admin`,
  });

  const sent = await sendEmail(emailConfig.config, {
    to: emailConfig.config.toEmail,
    subject: notify.subject,
    text: notify.text,
    replyTo: email,
  });

  if (!sent.ok) {
    warnings.push(
      "Saved, but could not email Pat right now. He can still see it in admin.",
    );
  }

  if (warnings.length > 0) {
    return NextResponse.json({ ok: true, warning: warnings.join(" ") });
  }

  return NextResponse.json({ ok: true });
}
