import type { ContactEmailConfig } from "./env";

type SendEmailInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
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
      ...(input.html ? { html: input.html } : {}),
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

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function toHtmlParagraphs(value: string): string {
  return escapeHtml(value)
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block.replaceAll("\n", "<br />");
      return `<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:#3f3f3f;">${lines}</p>`;
    })
    .join("");
}

export function buildVisitorReplyEmail(input: {
  question: string;
  answer: string;
  siteUrl: string;
}): { subject: string; text: string; html: string } {
  const siteUrl = input.siteUrl.replace(/\/+$/, "");
  const avatarUrl = `${siteUrl}/avatar.jpg`;
  const safeQuestion = escapeHtml(input.question);
  const answerHtml = toHtmlParagraphs(input.answer);

  return {
    subject: "Pat replied to your question",
    text: [
      "Hey, thanks for writing. Here's my reply:",
      "",
      `You asked: ${input.question}`,
      "",
      input.answer,
      "",
      "- Pat",
      siteUrl,
    ].join("\n"),
    html: `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Pat replied to your question</title>
  </head>
  <body style="margin:0;padding:0;background:#f7f7f7;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#f7f7f7;">
      <tr>
        <td align="center" style="padding:32px 16px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:520px;background:#ffffff;border-radius:16px;border:1px solid rgba(0,0,0,0.08);">
            <tr>
              <td style="padding:32px 28px 28px;">
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 24px;">
                  <tr>
                    <td style="padding-right:14px;vertical-align:middle;">
                      <img
                        src="${avatarUrl}"
                        alt="Pat"
                        width="56"
                        height="56"
                        style="display:block;width:56px;height:56px;border-radius:999px;object-fit:cover;border:1px solid rgba(0,0,0,0.1);"
                      />
                    </td>
                    <td style="vertical-align:middle;">
                      <p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:16px;font-weight:600;line-height:1.3;color:#0d0d0d;">
                        Pat
                      </p>
                      <p style="margin:2px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:13px;line-height:1.4;color:#8e8e8e;">
                        Replied to your question
                      </p>
                    </td>
                  </tr>
                </table>

                <p style="margin:0 0 20px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.55;color:#3f3f3f;">
                  Hey, thanks for writing. Here's my reply:
                </p>

                <p style="margin:0 0 8px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:12px;letter-spacing:0.04em;text-transform:uppercase;color:#8e8e8e;">
                  You asked
                </p>
                <p style="margin:0 0 24px;padding:14px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;line-height:1.5;color:#3f3f3f;background:#f7f7f7;border-radius:12px;">
                  ${safeQuestion}
                </p>

                <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
                  ${answerHtml}
                </div>

                <p style="margin:8px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:16px;line-height:1.55;color:#0d0d0d;">
                  - Pat
                </p>
                <p style="margin:4px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:14px;line-height:1.4;">
                  <a href="${siteUrl}" style="color:#0d0d0d;text-decoration:underline;">chayapat.me</a>
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`,
  };
}
