import { shortRequestId } from "./contact-ids";
import type { TelegramConfig } from "./env";

const TELEGRAM_API = "https://api.telegram.org";

export type TelegramUpdate = {
  update_id?: number;
  message?: TelegramMessage;
};

export type TelegramMessage = {
  message_id: number;
  text?: string;
  chat: { id: number; type?: string };
  from?: { id: number; username?: string; first_name?: string };
  reply_to_message?: {
    message_id: number;
    text?: string;
  };
};

export function verifyTelegramWebhook(
  request: Request,
  secret: string,
): boolean {
  const header = request.headers.get("x-telegram-bot-api-secret-token");
  return Boolean(header && header === secret);
}

export async function sendTelegramMessage(
  config: TelegramConfig,
  chatId: string | number,
  text: string,
  options?: { replyToMessageId?: number },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const response = await fetch(
    `${TELEGRAM_API}/bot${config.botToken}/sendMessage`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        disable_web_page_preview: true,
        ...(options?.replyToMessageId
          ? { reply_to_message_id: options.replyToMessageId }
          : {}),
      }),
    },
  );

  const body = await response.text();
  if (!response.ok) {
    let message = `Telegram send failed (${response.status}).`;
    try {
      const parsed = JSON.parse(body) as { description?: string };
      if (parsed.description) message = parsed.description;
    } catch {
      // keep default
    }
    return { ok: false, error: message };
  }
  return { ok: true };
}

export function buildAskPatTelegramNotify(input: {
  id: string;
  question: string;
  visitorEmail: string;
}): string {
  const short = shortRequestId(input.id);
  return [
    "New Ask Pat question",
    "",
    `Id: ${short}`,
    `From: ${input.visitorEmail}`,
    "",
    "Question:",
    input.question,
    "",
    "Reply to this message with your answer (first person as Pat).",
    "Or send: /answer " + short,
    "Then: /publish  /email  /dismiss",
  ].join("\n");
}

/** Extract short request id from a notify message body. */
export function parseRequestIdFromNotifyText(text: string | undefined): string | null {
  if (!text) return null;
  const match = /^Id:\s*([a-f0-9]{6,12})\s*$/im.exec(text);
  return match?.[1] ?? null;
}

export function parseCommand(text: string): {
  command: string;
  args: string;
} | null {
  const trimmed = text.trim();
  const match = /^\/([a-zA-Z]+)(?:@\w+)?(?:\s+([\s\S]*))?$/.exec(trimmed);
  if (!match) return null;
  return {
    command: match[1].toLowerCase(),
    args: (match[2] ?? "").trim(),
  };
}
