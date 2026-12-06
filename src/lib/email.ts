import type { ContactEmailConfig } from "./env";

type SendEmailInput = {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
};

export async function sendEmail(
  config: ContactEmailConfig,
  input: SendEmailInput,
): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: config.fromEmail,
      to: [input.to],
      subject: input.subject,
      text: input.text,
      ...(input.replyTo ? { reply_to: input.replyTo } : {}),
    }),
  });

  const text = await response.text();
  let data: { id?: string; message?: string; name?: string } = {};
  if (text) {
    try {
      data = JSON.parse(text) as typeof data;
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    return {
      ok: false,
      error: data.message ?? data.name ?? `Email failed (${response.status}).`,
    };
  }

  return { ok: true, id: data.id ?? "sent" };
}

export function buildOwnerNotifyEmail(input: {
  question: string;
  visitorEmail: string;
  adminUrl: string;
}): { subject: string; text: string } {
  return {
    subject: "New Ask Pat question",
    text: [
      "Someone left a question your bot could not answer.",
      "",
      `From: ${input.visitorEmail}`,
      "",
      "Question:",
      input.question,
      "",
      `Answer it in admin: ${input.adminUrl}`,
    ].join("\n"),
  };
}

export function buildVisitorReplyEmail(input: {
  question: string;
  answer: string;
}): { subject: string; text: string } {
  return {
    subject: "Pat replied to your question",
    text: [
      "Hey — thanks for writing. Here's my reply:",
      "",
      `You asked: ${input.question}`,
      "",
      input.answer,
      "",
      "— Pat",
      "https://chayapat.me",
    ].join("\n"),
  };
}
